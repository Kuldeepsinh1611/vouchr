const { Op } = require("sequelize");
const { Business, Customer, Invoice, Product } = require("../../../models");

const ROUTE_MAP = {
    dashboard: "/",
    home: "/",
    overview: "/",
    customers: "/customers",
    products: "/products",
    invoices: "/invoices",
    create_invoice: "/invoices/create",
    settings: "/settings",
};

const navigateTo = async ({ userId, page, invoice_id, invoice_number }) => {
    const key = String(page || "").trim().toLowerCase();

    if (key === "invoice_detail" || key === "edit_invoice") {
        const business = await Business.findOne({ where: { user_id: userId } });
        if (!business) {
            return { success: false, message: "Business not found." };
        }
        const where = { business_id: business.id };
        if (invoice_id) {
            where.id = Number(invoice_id);
        } else if (invoice_number) {
            where.invoice_number = String(invoice_number).trim();
        } else {
            return { success: false, message: "Please specify which invoice to open." };
        }

        const invoice = await Invoice.findOne({ where, attributes: ["id", "invoice_number"] });
        if (!invoice) {
            return { success: false, message: "Invoice not found." };
        }

        const path =
            key === "edit_invoice"
                ? `/invoices/${invoice.id}/edit`
                : `/invoices/${invoice.id}`;

        return {
            success: true,
            path,
            message: `Opening ${invoice.invoice_number}.`,
        };
    }

    const path = ROUTE_MAP[key];
    if (!path) {
        return {
            success: false,
            message: `Unknown page "${page}". Valid options: dashboard, customers, products, invoices, create_invoice, invoice_detail, edit_invoice, settings.`,
        };
    }

    return {
        success: true,
        path,
        message: `Navigating to ${key.replace("_", " ")}.`,
    };
};

const getBusinessSummary = async ({ userId }) => {
    const business = await Business.findOne({ where: { user_id: userId } });
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const [
        totalCustomers,
        totalProducts,
        totalInvoices,
        paidInvoices,
        pendingInvoices,
        overdueInvoices,
        draftInvoices,
        totalRevenue,
        pendingAmount,
    ] = await Promise.all([
        Customer.count({ where: { business_id: business.id, is_active: true } }),
        Product.count({ where: { business_id: business.id, is_active: true } }),
        Invoice.count({ where: { business_id: business.id } }),
        Invoice.count({ where: { business_id: business.id, status: "paid" } }),
        Invoice.count({
            where: { business_id: business.id, status: { [Op.in]: ["sent", "pending"] } },
        }),
        Invoice.count({ where: { business_id: business.id, status: "overdue" } }),
        Invoice.count({ where: { business_id: business.id, status: "draft" } }),
        Invoice.sum("total_amount", { where: { business_id: business.id, status: "paid" } }),
        Invoice.sum("total_amount", {
            where: {
                business_id: business.id,
                status: { [Op.in]: ["sent", "pending", "overdue"] },
            },
        }),
    ]);

    return {
        success: true,
        business_name: business.business_name,
        currency: business.currency || "INR",
        summary: {
            total_customers: totalCustomers,
            total_products: totalProducts,
            total_invoices: totalInvoices,
            paid_invoices: paidInvoices,
            pending_invoices: pendingInvoices,
            overdue_invoices: overdueInvoices,
            draft_invoices: draftInvoices,
            total_revenue: Number(totalRevenue || 0),
            outstanding_amount: Number(pendingAmount || 0),
        },
    };
};

module.exports = {
    navigateTo,
    getBusinessSummary,
};