const { Op } = require("sequelize");
const {
    Business,
    Customer,
    Invoice,
    InvoiceItem,
    Product,
} = require("../../../models");
const { generatePublicToken } = require("../../../utils/crypto");
const { generateInvoicePdf } = require("../../../utils/invoicePdf");
const {
    buildInvoiceEmailHtml,
    buildInvoiceEmailText,
} = require("../../../utils/emailTemplates");

const { sendEmail } = require("../../email.service");

const ALLOWED_STATUSES = [
    "draft",
    "sent",
    "pending",
    "paid",
    "overdue",
    "cancelled",
];

const getUserBusiness = async (userId) => {
    if (!userId) {
        throw new Error("Authenticated user is required");
    }
    return Business.findOne({ where: { user_id: userId } });
};

const buildPaymentUrl = (publicToken) => {
    const base = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    return `${base}/pay/${publicToken}`;
};

const ensurePublicToken = async (invoice) => {
    if (!invoice.public_token) {
        const token = generatePublicToken();
        await invoice.update({ public_token: token });
        invoice.public_token = token;
    }
    return invoice.public_token;
};

const findInvoice = async ({ businessId, invoice_id, invoice_number, includeItems = false }) => {
    const where = { business_id: businessId };
    if (invoice_id) {
        where.id = Number(invoice_id);
    } else if (invoice_number) {
        where.invoice_number = String(invoice_number).trim();
    } else {
        return null;
    }

    const include = [
        { model: Business, as: "business" },
        { model: Customer, as: "customer" },
    ];
    if (includeItems) {
        include.push({
            model: InvoiceItem,
            as: "items",
            include: [{ model: Product, as: "product", required: false }],
        });
    }

    return Invoice.findOne({ where, include });
};

const serializeInvoice = (inv) => ({
    id: inv.id,
    invoice_number: inv.invoice_number,
    status: inv.status,
    issue_date: inv.issue_date,
    due_date: inv.due_date || null,
    subtotal: Number(inv.subtotal || 0),
    tax_amount: Number(inv.tax_amount || 0),
    total_amount: Number(inv.total_amount || 0),
    customer: inv.customer
        ? {
            id: inv.customer.id,
            name: inv.customer.name,
            email: inv.customer.email || null,
            company_name: inv.customer.company_name || null,
        }
        : null,
    items: Array.isArray(inv.items)
        ? inv.items.map((item) => ({
            id: item.id,
            product_id: item.product_id || null,
            description: item.description,
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
            tax_rate: Number(item.tax_rate),
            total_amount: Number(item.total_amount),
        }))
        : undefined,
    notes: inv.notes || null,
    terms: inv.terms || null,
});

const prepareInvoiceItems = async ({ businessId, items }) => {
    let subtotal = 0;
    let taxAmount = 0;
    const prepared = [];

    for (const raw of items) {
        let description = raw.description ? String(raw.description).trim() : "";
        let unitPrice = raw.unit_price !== undefined ? Number(raw.unit_price) : NaN;
        let taxRate = raw.tax_rate !== undefined ? Number(raw.tax_rate) : NaN;
        let productId = raw.product_id ? Number(raw.product_id) : null;
        const quantity = Number(raw.quantity ?? 1);

        if (productId) {
            const product = await Product.findOne({
                where: { id: productId, business_id: businessId, is_active: true },
            });
            if (!product) {
                return { error: `Product ID ${productId} not found.` };
            }
            if (!description) description = product.name;
            if (!Number.isFinite(unitPrice)) unitPrice = Number(product.price);
            if (!Number.isFinite(taxRate)) taxRate = Number(product.tax_rate || 0);
        }

        if (!description) {
            return { error: "Each invoice item needs a description or valid product_id." };
        }
        if (!Number.isFinite(quantity) || quantity <= 0) {
            return { error: `Quantity for "${description}" must be greater than 0.` };
        }
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
            return { error: `Unit price for "${description}" must be 0 or greater.` };
        }
        if (!Number.isFinite(taxRate)) taxRate = 0;
        if (taxRate < 0 || taxRate > 100) {
            return { error: `Tax rate for "${description}" must be between 0 and 100.` };
        }

        const itemSubtotal = quantity * unitPrice;
        const itemTax = itemSubtotal * (taxRate / 100);
        const itemTotal = itemSubtotal + itemTax;

        subtotal += itemSubtotal;
        taxAmount += itemTax;

        prepared.push({
            product_id: productId,
            description,
            quantity,
            unit_price: unitPrice,
            tax_rate: taxRate,
            tax_amount: itemTax,
            total_amount: itemTotal,
        });
    }

    return {
        items: prepared,
        subtotal,
        taxAmount,
        totalAmount: subtotal + taxAmount,
    };
};

const searchInvoices = async ({ userId, query = "", status = "" }) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found.", invoices: [] };
    }

    const where = { business_id: business.id };
    const cleanStatus = String(status || "").trim().toLowerCase();
    if (cleanStatus && ALLOWED_STATUSES.includes(cleanStatus)) {
        where.status = cleanStatus;
    }

    const searchTerm = typeof query === "string" ? query.trim().slice(0, 150) : "";

    if (searchTerm) {
        where[Op.or] = [
            { invoice_number: { [Op.like]: `%${searchTerm}%` } },
            { "$customer.name$": { [Op.like]: `%${searchTerm}%` } },
            { "$customer.company_name$": { [Op.like]: `%${searchTerm}%` } },
        ];
    }

    const invoices = await Invoice.findAll({
        where,
        include: [
            {
                model: Customer,
                as: "customer",
                attributes: ["id", "name", "email", "company_name"],
                required: false,
            },
        ],
        order: [["created_at", "DESC"]],
        limit: 20,
        subQuery: false,
    });

    return {
        success: true,
        currency: business.currency || "INR",
        total: invoices.length,
        invoices: invoices.map(serializeInvoice),
        message: invoices.length
            ? "Invoices retrieved successfully."
            : "No matching invoices found.",
    };
};

const getInvoiceDetails = async ({ userId, invoice_id, invoice_number }) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const invoice = await findInvoice({
        businessId: business.id,
        invoice_id,
        invoice_number,
        includeItems: true,
    });

    if (!invoice) {
        return { success: false, message: "Invoice not found." };
    }

    await ensurePublicToken(invoice);

    return {
        success: true,
        currency: business.currency || "INR",
        invoice: serializeInvoice(invoice),
        payment_url: buildPaymentUrl(invoice.public_token),
    };
};

const createInvoice = async ({
    userId,
    customer_id,
    issue_date,
    due_date,
    notes,
    terms,
    items,
}) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const customer = await Customer.findOne({
        where: {
            id: Number(customer_id),
            business_id: business.id,
            is_active: true,
        },
    });
    if (!customer) {
        return { success: false, message: "Customer not found." };
    }

    if (!Array.isArray(items) || items.length === 0) {
        return { success: false, message: "At least one invoice item is required." };
    }

    const prepared = await prepareInvoiceItems({ businessId: business.id, items });
    if (prepared.error) {
        return { success: false, message: prepared.error };
    }

    const today = new Date().toISOString().slice(0, 10);
    const invoiceCount = await Invoice.count({
        where: { business_id: business.id },
    });
    const invoiceNumber = `${business.invoice_prefix || "INV"}-${String(invoiceCount + 1).padStart(4, "0")}`;

    const invoice = await Invoice.create({
        business_id: business.id,
        customer_id: customer.id,
        invoice_number: invoiceNumber,
        issue_date: issue_date || today,
        due_date: due_date || null,
        status: "draft",
        subtotal: prepared.subtotal,
        tax_amount: prepared.taxAmount,
        discount_amount: 0,
        total_amount: prepared.totalAmount,
        notes: notes || null,
        terms: terms || null,
        public_token: generatePublicToken(),
    });

    await InvoiceItem.bulkCreate(
        prepared.items.map((item) => ({ ...item, invoice_id: invoice.id }))
    );

    const created = await findInvoice({
        businessId: business.id,
        invoice_id: invoice.id,
        includeItems: true,
    });

    return {
        success: true,
        currency: business.currency || "INR",
        message: `Invoice ${created.invoice_number} created for ${customer.name}.`,
        invoice: serializeInvoice(created),
        payment_url: buildPaymentUrl(created.public_token),
    };
};

const updateInvoice = async ({
    userId,
    invoice_id,
    invoice_number,
    customer_id,
    issue_date,
    due_date,
    notes,
    terms,
    items,
}) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const invoice = await findInvoice({
        businessId: business.id,
        invoice_id,
        invoice_number,
        includeItems: true,
    });
    if (!invoice) {
        return { success: false, message: "Invoice not found." };
    }

    if (["paid", "cancelled"].includes(invoice.status)) {
        return { success: false, message: `Cannot edit a ${invoice.status} invoice.` };
    }

    const updates = {};
    if (customer_id !== undefined) {
        const customer = await Customer.findOne({
            where: { id: Number(customer_id), business_id: business.id, is_active: true },
        });
        if (!customer) {
            return { success: false, message: "Selected customer not found." };
        }
        updates.customer_id = customer.id;
    }
    if (issue_date !== undefined) updates.issue_date = issue_date;
    if (due_date !== undefined) updates.due_date = due_date || null;
    if (notes !== undefined) updates.notes = notes || null;
    if (terms !== undefined) updates.terms = terms || null;

    if (Array.isArray(items) && items.length > 0) {
        const prepared = await prepareInvoiceItems({ businessId: business.id, items });
        if (prepared.error) {
            return { success: false, message: prepared.error };
        }
        updates.subtotal = prepared.subtotal;
        updates.tax_amount = prepared.taxAmount;
        updates.total_amount = prepared.totalAmount;

        await InvoiceItem.destroy({ where: { invoice_id: invoice.id } });
        await InvoiceItem.bulkCreate(
            prepared.items.map((item) => ({ ...item, invoice_id: invoice.id }))
        );
    }

    if (Object.keys(updates).length > 0) {
        await invoice.update(updates);
    }

    const refreshed = await findInvoice({
        businessId: business.id,
        invoice_id: invoice.id,
        includeItems: true,
    });

    return {
        success: true,
        currency: business.currency || "INR",
        message: `Invoice ${refreshed.invoice_number} updated successfully.`,
        invoice: serializeInvoice(refreshed),
    };
};

const updateInvoiceStatus = async ({ userId, invoice_id, invoice_number, status }) => {
    const cleanStatus = String(status || "").trim().toLowerCase();
    if (!ALLOWED_STATUSES.includes(cleanStatus)) {
        return { success: false, message: "Invalid invoice status." };
    }

    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const invoice = await findInvoice({
        businessId: business.id,
        invoice_id,
        invoice_number,
    });
    if (!invoice) {
        return { success: false, message: "Invoice not found." };
    }

    await invoice.update({ status: cleanStatus });

    return {
        success: true,
        message: `Invoice ${invoice.invoice_number} marked as ${cleanStatus}.`,
        invoice: serializeInvoice(invoice),
    };
};

const findInvoiceForCancel = async ({ userId, invoice_id, invoice_number }) => {
    const business = await getUserBusiness(userId);
    if (!business) return null;
    return findInvoice({ businessId: business.id, invoice_id, invoice_number });
};

const cancelInvoice = async ({ userId, invoice_id, invoice_number }) => {
    const invoice = await findInvoiceForCancel({ userId, invoice_id, invoice_number });
    if (!invoice) {
        return { success: false, message: "Invoice not found." };
    }
    if (invoice.status === "cancelled") {
        return { success: false, message: `Invoice ${invoice.invoice_number} is already cancelled.` };
    }
    if (invoice.status === "paid") {
        return { success: false, message: `Paid invoice ${invoice.invoice_number} cannot be cancelled.` };
    }

    await invoice.update({ status: "cancelled" });

    return {
        success: true,
        message: `Invoice ${invoice.invoice_number} has been cancelled.`,
        invoice: serializeInvoice(invoice),
    };
};

const sendInvoiceByEmail = async ({ userId, invoice_id, invoice_number }) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const invoice = await findInvoice({
        businessId: business.id,
        invoice_id,
        invoice_number,
        includeItems: true,
    });
    if (!invoice) {
        return { success: false, message: "Invoice not found." };
    }
    if (!invoice.customer?.email) {
        return {
            success: false,
            message: `Customer ${invoice.customer?.name || ""} does not have an email address. Please add an email first.`,
        };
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
        html: buildInvoiceEmailHtml({
            invoice,
            business,
            customer: invoice.customer,
            paymentUrl,
        }),
        text: buildInvoiceEmailText({
            invoice,
            business,
            customer: invoice.customer,
            paymentUrl,
        }),
        attachments: [
            {
                filename: `${invoice.invoice_number}.pdf`,
                content: pdfBuffer,
                contentType: "application/pdf",
            },
        ],
    });

    if (invoice.status === "draft") {
        await invoice.update({ status: "sent" });
    }

    return {
        success: true,
        message: `Invoice ${invoice.invoice_number} emailed to ${invoice.customer.email}.`,
        invoice: serializeInvoice(invoice),
        payment_url: paymentUrl,
    };
};

const getInvoicePaymentLink = async ({ userId, invoice_id, invoice_number }) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const invoice = await findInvoice({
        businessId: business.id,
        invoice_id,
        invoice_number,
    });
    if (!invoice) {
        return { success: false, message: "Invoice not found." };
    }

    await ensurePublicToken(invoice);
    const paymentUrl = buildPaymentUrl(invoice.public_token);

    return {
        success: true,
        invoice_id: invoice.id,
        invoice_number: invoice.invoice_number,
        payment_url: paymentUrl,
        message: `Payment link ready for ${invoice.invoice_number}.`,
    };
};

module.exports = {
    searchInvoices,
    getInvoiceDetails,
    createInvoice,
    updateInvoice,
    updateInvoiceStatus,
    findInvoiceForCancel,
    cancelInvoice,
    sendInvoiceByEmail,
    getInvoicePaymentLink,
};