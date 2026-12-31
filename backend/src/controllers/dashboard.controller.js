const { Op, fn, col } = require("sequelize");

const { Invoice, Customer, Business, Payment } = require("../models");
const { sequelize } = require("../config/database");

const getDashboardData = async (req, res) => {
    try {
        // Find the logged-in user's business.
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

        const businessId = business.id;

        // Get the invoice statistics.
        const [
            totalInvoices,
            pendingInvoices,
            paidInvoices,
            totalRevenue,
        ] = await Promise.all([
            Invoice.count({
                where: {
                    business_id: businessId,
                },
            }),

            Invoice.count({
                where: {
                    business_id: businessId,
                    status: {
                        [Op.in]: ["sent", "pending", "overdue"],
                    },
                },
            }),

            Invoice.count({
                where: {
                    business_id: businessId,
                    status: "paid",
                },
            }),

            Invoice.sum("total_amount", {
                where: {
                    business_id: businessId,
                    status: "paid",
                },
            }),
        ]);

        // Calculate the date range: current month + previous five months.
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

        // Prefer real captured Payment timestamps (payments.paid_at) when available
        const paymentMonthExpr = fn("DATE_FORMAT", col("paid_at"), "%Y-%m");
        const capturedPaymentRows = await Payment.findAll({
            attributes: [
                [paymentMonthExpr, "month"],
                [fn("SUM", col("amount")), "revenue"],
            ],
            where: {
                business_id: businessId,
                status: "captured",
                paid_at: {
                    [Op.gte]: startDate,
                    [Op.lt]: endDate,
                },
            },
            group: [paymentMonthExpr],
            order: [[paymentMonthExpr, "ASC"]],
            raw: true,
        });

        let monthlyRevenueRows = capturedPaymentRows;

        // Fallback to paid invoices updated_at if no gateway payment rows exist yet
        if (monthlyRevenueRows.length === 0) {
            const invoiceMonthExpr = fn("DATE_FORMAT", col("updated_at"), "%Y-%m");
            monthlyRevenueRows = await Invoice.findAll({
                attributes: [
                    [invoiceMonthExpr, "month"],
                    [fn("SUM", col("total_amount")), "revenue"],
                ],
                where: {
                    business_id: businessId,
                    status: "paid",
                    updated_at: {
                        [Op.gte]: startDate,
                        [Op.lt]: endDate,
                    },
                },
                group: [invoiceMonthExpr],
                order: [[invoiceMonthExpr, "ASC"]],
                raw: true,
            });
        }

        const monthlyRevenueMap = new Map(
            monthlyRevenueRows.map((item) => [
                item.month,
                Number(item.revenue) || 0,
            ])
        );

        const monthlyRevenue = [];

        for (let i = 0; i < 6; i++) {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - 5 + i,
                1
            );

            const year = date.getFullYear();
            const monthNumber = String(date.getMonth() + 1).padStart(2, "0");
            const monthKey = `${year}-${monthNumber}`;

            monthlyRevenue.push({
                month: monthKey,
                revenue: monthlyRevenueMap.get(monthKey) || 0,
            });
        }

        // Get the five most recent invoices.
        const recentInvoices = await Invoice.findAll({
            where: {
                business_id: businessId,
            },
            attributes: [
                "id",
                "invoice_number",
                "issue_date",
                "due_date",
                "status",
                "total_amount",
                "created_at",
            ],
            include: [
                {
                    model: Customer,
                    as: "customer",
                    attributes: [
                        "id",
                        "name",
                        "company_name",
                    ],
                },
            ],
            order: [["created_at", "DESC"]],
            limit: 5,
        });

        return res.status(200).json({
            success: true,
            message: "Dashboard data fetched successfully",
            data: {
                stats: {
                    totalInvoices,
                    pendingInvoices,
                    paidInvoices,
                    totalRevenue: Number(totalRevenue) || 0,
                },
                monthlyRevenue,
                recentInvoices,
            },
        });
    } catch (error) {
        console.error("Get dashboard data error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard data",
        });
    }
};

module.exports = {
    getDashboardData,
};