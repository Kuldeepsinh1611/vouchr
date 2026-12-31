const {
    Business,
    Customer,
    Invoice,
    InvoiceItem,
    Payment,
    PaymentAccount,
} = require("../models");
const { decryptSecret } = require("../utils/crypto");
const {
    createRazorpayOrder,
    fetchRazorpayPayment,
    verifyCheckoutSignature,
} = require("../services/razorpay.service");
const { sendEmail } = require("../services/email.service");

const sendReceiptEmailSafe = async ({ invoice, business, customer, payment }) => {
    try {
        if (!customer?.email || !process.env.SMTP_HOST) return;

        await sendEmail({
            to: customer.email,
            subject: `Payment received for ${invoice.invoice_number} — ${business.business_name}`,
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #14151a;">
                    <h2>Payment Receipt — ${invoice.invoice_number}</h2>
                    <p>Hello ${customer.name},</p>
                    <p>We received your payment for <strong>${business.business_name}</strong>.</p>
                    <p>
                        <strong>Amount Paid:</strong> ${payment.currency} ${Number(payment.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}<br/>
                        <strong>Transaction ID:</strong> ${payment.transaction_id}<br/>
                        <strong>Method:</strong> ${(payment.method || "online").toUpperCase()}<br/>
                        <strong>Status:</strong> Paid
                    </p>
                    <p>Thank you for your business!</p>
                </div>
            `,
        });
    } catch (err) {
        console.error("Receipt email failed (non-fatal):", err.message);
    }
};

const getPublicInvoiceByToken = async (token) => {
    return Invoice.findOne({
        where: { public_token: token },
        include: [
            {
                model: Business,
                as: "business",
                attributes: [
                    "id",
                    "business_name",
                    "email",
                    "phone",
                    "address",
                    "city",
                    "state",
                    "country",
                    "tax_number",
                    "currency",
                ],
            },
            {
                model: Customer,
                as: "customer",
                attributes: ["id", "name", "company_name", "email", "phone", "address"],
            },
            {
                model: InvoiceItem,
                as: "items",
                attributes: [
                    "id",
                    "description",
                    "quantity",
                    "unit_price",
                    "tax_rate",
                    "total_amount",
                ],
            },
            {
                model: Payment,
                as: "payments",
                attributes: ["id", "provider", "transaction_id", "amount", "currency", "method", "status", "paid_at"],
                required: false,
            },
        ],
    });
};

const getPublicInvoice = async (req, res) => {
    try {
        const { token } = req.params;
        const invoice = await getPublicInvoiceByToken(token);

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice link is invalid or expired",
            });
        }

        const razorpayAccount = await PaymentAccount.findOne({
            where: {
                business_id: invoice.business_id,
                provider: "razorpay",
                status: "connected",
            },
            attributes: ["id", "mode", "status"],
        });

        return res.status(200).json({
            success: true,
            data: {
                invoice: {
                    id: invoice.id,
                    invoice_number: invoice.invoice_number,
                    public_token: invoice.public_token,
                    issue_date: invoice.issue_date,
                    due_date: invoice.due_date,
                    status: invoice.status,
                    subtotal: invoice.subtotal,
                    tax_amount: invoice.tax_amount,
                    total_amount: invoice.total_amount,
                    notes: invoice.notes,
                    terms: invoice.terms,
                    business: invoice.business,
                    customer: invoice.customer,
                    items: invoice.items,
                    payments: invoice.payments || [],
                },
                payment_options: {
                    razorpay_enabled: Boolean(razorpayAccount),
                    mode: razorpayAccount?.mode || null,
                },
            },
        });
    } catch (error) {
        console.error("Get public invoice error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load invoice",
        });
    }
};

const createPublicRazorpayOrder = async (req, res) => {
    try {
        const { token } = req.params;
        const invoice = await getPublicInvoiceByToken(token);

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        if (invoice.status === "paid") {
            return res.status(400).json({
                success: false,
                message: "This invoice is already paid",
            });
        }

        if (invoice.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled invoices cannot be paid",
            });
        }

        const amountInSubunits = Math.round(Number(invoice.total_amount || 0) * 100);
        if (amountInSubunits <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invoice total must be greater than zero",
            });
        }

        const account = await PaymentAccount.findOne({
            where: {
                business_id: invoice.business_id,
                provider: "razorpay",
                status: "connected",
            },
        });

        if (!account || !account.encrypted_credentials) {
            return res.status(400).json({
                success: false,
                message: "Online payments are not enabled for this merchant yet",
            });
        }

        const creds = JSON.parse(decryptSecret(account.encrypted_credentials));
        const currency = invoice.business?.currency || "INR";

        // Always compute payable amount from DB — never trust client input
        const order = await createRazorpayOrder({
            authType: account.auth_type,
            keyId: account.key_id,
            keySecret: creds.key_secret,
            accessToken: creds.access_token,
            amountInSubunits,
            currency,
            receipt: invoice.invoice_number,
            notes: {
                invoice_id: String(invoice.id),
                invoice_number: invoice.invoice_number,
                business_id: String(invoice.business_id),
            },
        });

        return res.status(200).json({
            success: true,
            data: {
                order_id: order.id,
                key_id: account.key_id,
                amount: order.amount,
                currency: order.currency,
                mode: account.mode,
                invoice_number: invoice.invoice_number,
                business_name: invoice.business?.business_name || "Vouchr Merchant",
                customer: {
                    name: invoice.customer?.name || "",
                    email: invoice.customer?.email || "",
                    contact: invoice.customer?.phone || "",
                },
            },
        });
    } catch (error) {
        console.error("Create public Razorpay order error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to initialize payment",
        });
    }
};

const verifyPublicRazorpayPayment = async (req, res) => {
    try {
        const { token } = req.params;
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                success: false,
                message: "Missing Razorpay payment verification fields",
            });
        }

        const invoice = await getPublicInvoiceByToken(token);
        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        const account = await PaymentAccount.findOne({
            where: {
                business_id: invoice.business_id,
                provider: "razorpay",
                status: "connected",
            },
        });

        if (!account || !account.encrypted_credentials) {
            return res.status(400).json({
                success: false,
                message: "Merchant Razorpay account is unavailable",
            });
        }

        const creds = JSON.parse(decryptSecret(account.encrypted_credentials));

        const valid = verifyCheckoutSignature({
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id,
            signature: razorpay_signature,
            keySecret: creds.key_secret,
        });

        if (!valid) {
            return res.status(400).json({
                success: false,
                message: "Payment signature verification failed",
            });
        }

        // Idempotency: return existing payment if webhook already recorded it
        let payment = await Payment.findOne({
            where: { transaction_id: razorpay_payment_id },
        });

        if (!payment) {
            let method = "online";
            let rawPayload = null;
            try {
                const fetched = await fetchRazorpayPayment({
                    authType: account.auth_type,
                    keyId: account.key_id,
                    keySecret: creds.key_secret,
                    accessToken: creds.access_token,
                    paymentId: razorpay_payment_id,
                });
                method = fetched?.method || "online";
                rawPayload = fetched;
            } catch (err) {
                console.warn("Could not fetch Razorpay payment method:", err.message);
            }

            payment = await Payment.create({
                business_id: invoice.business_id,
                invoice_id: invoice.id,
                payment_account_id: account.id,
                provider: "razorpay",
                order_id: razorpay_order_id,
                transaction_id: razorpay_payment_id,
                amount: Number(invoice.total_amount),
                currency: invoice.business?.currency || "INR",
                method,
                status: "captured",
                paid_at: new Date(),
                raw_payload: rawPayload,
            });

            await invoice.update({ status: "paid" });

            await sendReceiptEmailSafe({
                invoice,
                business: invoice.business,
                customer: invoice.customer,
                payment,
            });
        } else if (invoice.status !== "paid") {
            await invoice.update({ status: "paid" });
        }

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            data: {
                status: "paid",
                payment: {
                    id: payment.id,
                    provider: payment.provider,
                    transaction_id: payment.transaction_id,
                    amount: payment.amount,
                    currency: payment.currency,
                    method: payment.method,
                    status: payment.status,
                    paid_at: payment.paid_at,
                },
            },
        });
    } catch (error) {
        console.error("Verify public Razorpay payment error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to verify payment",
        });
    }
};

module.exports = {
    getPublicInvoice,
    createPublicRazorpayOrder,
    verifyPublicRazorpayPayment,
    sendReceiptEmailSafe,
};