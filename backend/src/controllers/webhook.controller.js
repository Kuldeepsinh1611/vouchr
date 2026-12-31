const {
    Business,
    Customer,
    Invoice,
    Payment,
    PaymentAccount,
} = require("../models");
const { decryptSecret } = require("../utils/crypto");
const { verifyWebhookSignature } = require("../services/razorpay.service");
const { sendReceiptEmailSafe } = require("./publicPayment.controller");

/**
 * Per-merchant Razorpay webhook endpoint.
 * URL: POST /api/webhooks/razorpay/:webhookToken
 * Acts as a reliable safety net when a customer closes the tab before /verify runs.
 */
const handleRazorpayWebhook = async (req, res) => {
    try {
        const { webhookToken } = req.params;
        const signature = req.get("x-razorpay-signature");

        const account = await PaymentAccount.findOne({
            where: {
                webhook_token: webhookToken,
                provider: "razorpay",
            },
        });

        if (!account || !account.encrypted_webhook_secret) {
            return res.status(404).json({
                success: false,
                message: "Webhook endpoint not configured",
            });
        }

        const webhookSecret = decryptSecret(account.encrypted_webhook_secret);
        const rawBody = req.rawBody;

        const isValid = verifyWebhookSignature({
            rawBody,
            signature,
            webhookSecret,
        });

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid webhook signature",
            });
        }

        const event = req.body?.event;
        if (event !== "payment.captured" && event !== "order.paid") {
            return res.status(200).json({ received: true, ignored: event });
        }

        const paymentEntity = req.body?.payload?.payment?.entity;
        if (!paymentEntity?.id) {
            return res.status(200).json({ received: true, ignored: "no_payment_entity" });
        }

        const invoiceId = Number(paymentEntity.notes?.invoice_id);
        const businessId = Number(paymentEntity.notes?.business_id);

        if (!invoiceId || businessId !== account.business_id) {
            return res.status(200).json({ received: true, ignored: "unrelated_order" });
        }

        const invoice = await Invoice.findOne({
            where: { id: invoiceId, business_id: account.business_id },
            include: [
                { model: Business, as: "business" },
                { model: Customer, as: "customer" },
            ],
        });

        if (!invoice) {
            return res.status(200).json({ received: true, ignored: "invoice_not_found" });
        }

        // Idempotency check
        const existing = await Payment.findOne({
            where: { transaction_id: paymentEntity.id },
        });

        if (existing) {
            if (invoice.status !== "paid") {
                await invoice.update({ status: "paid" });
            }
            return res.status(200).json({ received: true, duplicate: true });
        }

        const payment = await Payment.create({
            business_id: account.business_id,
            invoice_id: invoice.id,
            payment_account_id: account.id,
            provider: "razorpay",
            order_id: paymentEntity.order_id || null,
            transaction_id: paymentEntity.id,
            amount: Number(paymentEntity.amount || 0) / 100,
            currency: paymentEntity.currency || invoice.business?.currency || "INR",
            method: paymentEntity.method || "online",
            status: "captured",
            paid_at: paymentEntity.created_at
                ? new Date(paymentEntity.created_at * 1000)
                : new Date(),
            raw_payload: paymentEntity,
        });

        await invoice.update({ status: "paid" });

        await sendReceiptEmailSafe({
            invoice,
            business: invoice.business,
            customer: invoice.customer,
            payment,
        });

        return res.status(200).json({ received: true, recorded: true });
    } catch (error) {
        console.error("Razorpay webhook error:", error);
        return res.status(500).json({
            success: false,
            message: "Webhook processing failed",
        });
    }
};

module.exports = {
    handleRazorpayWebhook,
};