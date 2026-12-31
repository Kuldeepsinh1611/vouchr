const {
    Invoice,
    InvoiceItem,
    Customer,
    Product,
    Business,
    Payment,
} = require("../models");

const fs = require("fs");
const path = require("path");

const { generateInvoicePdf } = require("../utils/invoicePdf");
const { sendEmail } = require("../services/email.service");
const { generatePublicToken } = require("../utils/crypto");

const ensurePublicToken = async (invoice) => {
    if (!invoice.public_token) {
        const token = generatePublicToken();
        await invoice.update({ public_token: token });
        invoice.public_token = token;
    }
    return invoice.public_token;
};

const buildPaymentUrl = (publicToken) => {
    const frontendBase = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    return `${frontendBase}/pay/${publicToken}`;
};

const createInvoice = async (req, res) => {
    try {
        const {
            customer_id,
            issue_date,
            due_date,
            notes,
            terms,
            items,
        } = req.body;

        if (!customer_id) {
            return res.status(400).json({
                success: false,
                message: "Customer is required",
            });
        }

        if (!issue_date) {
            return res.status(400).json({
                success: false,
                message: "Issue date is required",
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one invoice item is required",
            });
        }

        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const customer = await Customer.findOne({
            where: {
                id: customer_id,
                business_id: business.id,
                is_active: true,
            },
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        let subtotal = 0;
        let taxAmount = 0;

        const preparedItems = [];

        for (const item of items) {
            const {
                product_id,
                description,
                quantity,
                unit_price,
                tax_rate,
            } = item;

            if (!description) {
                return res.status(400).json({
                    success: false,
                    message: "Item description is required",
                });
            }

            if (
                quantity === undefined ||
                quantity === null ||
                Number(quantity) <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Item quantity must be greater than 0",
                });
            }

            if (
                unit_price === undefined ||
                unit_price === null ||
                Number(unit_price) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Item price must be 0 or greater",
                });
            }

            const qty = Number(quantity);
            const price = Number(unit_price);
            const rate = Number(tax_rate || 0);

            if (rate < 0 || rate > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Tax rate must be between 0 and 100",
                });
            }

            if (product_id) {
                const product = await Product.findOne({
                    where: {
                        id: product_id,
                        business_id: business.id,
                        is_active: true,
                    },
                });

                if (!product) {
                    return res.status(404).json({
                        success: false,
                        message: "Product not found",
                    });
                }
            }

            const itemSubtotal = qty * price;
            const itemTax = itemSubtotal * (rate / 100);
            const itemTotal = itemSubtotal + itemTax;

            subtotal += itemSubtotal;
            taxAmount += itemTax;

            preparedItems.push({
                product_id: product_id || null,
                description,
                quantity: qty,
                unit_price: price,
                tax_rate: rate,
                tax_amount: itemTax,
                total_amount: itemTotal,
            });
        }

        const totalAmount = subtotal + taxAmount;

        const invoiceCount = await Invoice.count({
            where: {
                business_id: business.id,
            },
        });

        const invoiceNumber = `${business.invoice_prefix}-${String(
            invoiceCount + 1
        ).padStart(4, "0")}`;

        const invoice = await Invoice.create({
            business_id: business.id,
            customer_id: customer.id,
            invoice_number: invoiceNumber,
            issue_date,
            due_date: due_date || null,
            status: "draft",
            subtotal,
            tax_amount: taxAmount,
            discount_amount: 0,
            total_amount: totalAmount,
            notes: notes || null,
            terms: terms || null,
            public_token: generatePublicToken(),
        });

        await InvoiceItem.bulkCreate(
            preparedItems.map((item) => ({
                ...item,
                invoice_id: invoice.id,
            }))
        );

        const createdInvoice = await Invoice.findByPk(invoice.id, {
            include: [
                {
                    model: Customer,
                    as: "customer",
                },
                {
                    model: InvoiceItem,
                    as: "items",
                },
            ],
        });

        return res.status(201).json({
            success: true,
            message: "Invoice created successfully",
            data: {
                invoice: createdInvoice,
            },
        });
    } catch (error) {
        console.error("Create invoice error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const updateInvoice = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            customer_id,
            issue_date,
            due_date,
            notes,
            terms,
            items,
        } = req.body;

        if (!customer_id || !issue_date) {
            return res.status(400).json({
                success: false,
                message: "Customer and issue date are required",
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one invoice item is required",
            });
        }

        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const invoice = await Invoice.findOne({
            where: {
                id,
                business_id: business.id,
            },
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        if (["paid", "cancelled"].includes(invoice.status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot edit a ${invoice.status} invoice`,
            });
        }

        const customer = await Customer.findOne({
            where: {
                id: customer_id,
                business_id: business.id,
                is_active: true,
            },
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        let subtotal = 0;
        let taxAmount = 0;

        const preparedItems = [];

        for (const item of items) {
            const quantity = Number(item.quantity);
            const unitPrice = Number(item.unit_price);
            const taxRate = Number(item.tax_rate || 0);

            if (!item.description?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Item description is required",
                });
            }

            if (!Number.isFinite(quantity) || quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Item quantity must be greater than 0",
                });
            }

            if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Item price cannot be negative",
                });
            }

            if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Tax rate must be between 0 and 100",
                });
            }

            if (item.product_id) {
                const product = await Product.findOne({
                    where: {
                        id: item.product_id,
                        business_id: business.id,
                        is_active: true,
                    },
                });

                if (!product) {
                    return res.status(404).json({
                        success: false,
                        message: "One or more selected products were not found",
                    });
                }
            }

            const itemSubtotal = quantity * unitPrice;
            const itemTax = itemSubtotal * (taxRate / 100);
            const itemTotal = itemSubtotal + itemTax;

            subtotal += itemSubtotal;
            taxAmount += itemTax;

            preparedItems.push({
                invoice_id: invoice.id,
                product_id: item.product_id || null,
                description: item.description.trim(),
                quantity,
                unit_price: unitPrice,
                tax_rate: taxRate,
                tax_amount: itemTax,
                total_amount: itemTotal,
            });
        }

        const totalAmount = subtotal + taxAmount;

        await invoice.update({
            customer_id,
            issue_date,
            due_date: due_date || null,
            subtotal,
            tax_amount: taxAmount,
            total_amount: totalAmount,
            notes: notes || null,
            terms: terms || null,
        });

        await InvoiceItem.destroy({
            where: {
                invoice_id: invoice.id,
            },
        });

        await InvoiceItem.bulkCreate(preparedItems);

        const updatedInvoice = await Invoice.findByPk(invoice.id, {
            include: [
                {
                    model: Customer,
                    as: "customer",
                },
                {
                    model: InvoiceItem,
                    as: "items",
                    include: [
                        {
                            model: Product,
                            as: "product",
                            required: false,
                        },
                    ],
                },
            ],
        });

        return res.status(200).json({
            success: true,
            message: "Invoice updated successfully",
            data: {
                invoice: updatedInvoice,
            },
        });
    } catch (error) {
        console.error("Update invoice error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update invoice",
        });
    }
};

const getInvoices = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const invoices = await Invoice.findAll({
            where: {
                business_id: business.id,
            },
            include: [
                {
                    model: Customer,
                    as: "customer",
                    attributes: [
                        "id",
                        "name",
                        "email",
                        "phone",
                        "company_name",
                    ],
                },
                {
                    model: InvoiceItem,
                    as: "items",
                },
            ],
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Invoices fetched successfully",
            data: {
                invoices,
            },
        });
    } catch (error) {
        console.error("Get invoices error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const getInvoiceById = async (req, res) => {
    try {
        const { id } = req.params;

        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const invoice = await Invoice.findOne({
            where: {
                id,
                business_id: business.id,
            },
            include: [
                {
                    model: Customer,
                    as: "customer",
                },
                {
                    model: InvoiceItem,
                    as: "items",
                    include: [
                        {
                            model: Product,
                            as: "product",
                            required: false,
                        },
                    ],
                },
                {
                    model: Payment,
                    as: "payments",
                    attributes: [
                        "id",
                        "provider",
                        "order_id",
                        "transaction_id",
                        "amount",
                        "currency",
                        "method",
                        "status",
                        "paid_at",
                    ],
                    required: false,
                },
            ],
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        await ensurePublicToken(invoice);

        return res.status(200).json({
            success: true,
            message: "Invoice fetched successfully",
            data: {
                invoice,
            },
        });
    } catch (error) {
        console.error("Get invoice error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const updateInvoiceStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "draft",
            "sent",
            "pending",
            "paid",
            "overdue",
            "cancelled",
        ];

        if (!status || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice status",
            });
        }

        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const invoice = await Invoice.findOne({
            where: {
                id,
                business_id: business.id,
            },
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        await invoice.update({
            status,
        });

        return res.status(200).json({
            success: true,
            message: "Invoice status updated successfully",
            data: {
                invoice,
            },
        });
    } catch (error) {
        console.error(
            "Update invoice status error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const downloadInvoicePdf = async (req, res) => {
    try {
        const { id } = req.params;

        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const invoice = await Invoice.findOne({
            where: {
                id,
                business_id: business.id,
            },
            include: [
                {
                    model: Business,
                    as: "business",
                },
                {
                    model: Customer,
                    as: "customer",
                },
                {
                    model: InvoiceItem,
                    as: "items",
                    include: [
                        {
                            model: Product,
                            as: "product",
                            required: false,
                        },
                    ],
                },
            ],
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        await ensurePublicToken(invoice);

        const pdfBuffer = await generateInvoicePdf({
            ...invoice.toJSON(),
            payment_url: buildPaymentUrl(invoice.public_token),
        });

        const uploadDir = path.join(
            __dirname,
            "../../uploads/invoices"
        );

        await fs.promises.mkdir(uploadDir, {
            recursive: true,
        });

        const fileName = `${invoice.invoice_number}.pdf`;

        const filePath = path.join(
            uploadDir,
            fileName
        );

        await fs.promises.writeFile(
            filePath,
            pdfBuffer
        );

        const pdfUrl = `/uploads/invoices/${fileName}`;

        await invoice.update({
            pdf_url: pdfUrl,
        });

        res.setHeader(
            "Content-Type",
            "application/pdf"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${fileName}"`
        );

        return res.send(pdfBuffer);
    } catch (error) {
        console.error(
            "Download invoice PDF error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to generate invoice PDF",
        });
    }
};

const sendInvoiceEmail = async (req, res) => {
    try {
        const { id } = req.params;

        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const invoice = await Invoice.findOne({
            where: {
                id,
                business_id: business.id,
            },
            include: [
                {
                    model: Business,
                    as: "business",
                },
                {
                    model: Customer,
                    as: "customer",
                },
                {
                    model: InvoiceItem,
                    as: "items",
                    include: [
                        {
                            model: Product,
                            as: "product",
                            required: false,
                        },
                    ],
                },
            ],
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        if (!invoice.customer?.email) {
            return res.status(400).json({
                success: false,
                message: "Customer does not have an email address",
            });
        }

        await ensurePublicToken(invoice);
        const paymentUrl = buildPaymentUrl(invoice.public_token);

        const pdfBuffer = await generateInvoicePdf({
            ...invoice.toJSON(),
            payment_url: paymentUrl,
        });

        await sendEmail({
            to: invoice.customer.email,
            subject: `Invoice ${invoice.invoice_number} from ${business.business_name}`,
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #14151a;">
                    <h2>Invoice ${invoice.invoice_number}</h2>

                    <p>Hello ${invoice.customer.name},</p>

                    <p>
                        Please find your invoice from
                        <strong>${business.business_name}</strong>
                        attached to this email.
                    </p>

                    <p>
                        <strong>Invoice:</strong> ${invoice.invoice_number}<br>
                        <strong>Total:</strong> ₹${Number(invoice.total_amount).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
            })}
                    </p>

                    ${invoice.due_date
                    ? `
                                <p>
                                    <strong>Due Date:</strong>
                                    ${invoice.due_date}
                                </p>
                            `
                    : ""
                }

                    ${invoice.status !== "paid" && invoice.status !== "cancelled"
                    ? `
                                <p style="margin: 24px 0;">
                                    <a href="${paymentUrl}" style="display: inline-block; padding: 12px 24px; border-radius: 999px; background: #14151a; color: #ffffff; text-decoration: none; font-weight: 600;">
                                        View &amp; Pay Invoice →
                                    </a>
                                </p>
                            `
                    : ""
                }

                    <p>
                        Thank you for your business.
                    </p>

                    <p>
                        Regards,<br>
                        <strong>${business.business_name}</strong>
                    </p>
                </div>
            `,
            attachments: [
                {
                    filename: `${invoice.invoice_number}.pdf`,
                    content: pdfBuffer,
                    contentType: "application/pdf",
                },
            ],
        });

        await invoice.update({
            status: "sent",
        });

        return res.status(200).json({
            success: true,
            message: "Invoice sent successfully",
            data: {
                invoice_id: invoice.id,
                invoice_number: invoice.invoice_number,
                customer_email: invoice.customer.email,
                status: "sent",
            },
        });
    } catch (error) {
        console.error(
            "Send invoice email error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to send invoice email",
        });
    }
};

module.exports = {
    createInvoice,
    updateInvoice,
    getInvoices,
    getInvoiceById,
    updateInvoiceStatus,
    downloadInvoicePdf,
    sendInvoiceEmail,
};