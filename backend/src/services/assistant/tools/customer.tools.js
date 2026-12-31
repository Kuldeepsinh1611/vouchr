
const { Op } = require("sequelize");
const { Customer, Business } = require("../../../models");

const searchCustomers = async ({ userId, query = "" }) => {
    try {
        if (!userId) {
            throw new Error("Authenticated user is required");
        }

        const business = await Business.findOne({
            where: {
                user_id: userId,
            },
        });

        if (!business) {
            return {
                success: false,
                message: "Business not found.",
                customers: [],
            };
        }

        const searchTerm =
            typeof query === "string" ? query.trim().slice(0, 150) : "";

        const where = {
            business_id: business.id,
            is_active: true,
        };

        if (searchTerm) {
            where[Op.or] = [
                { name: { [Op.like]: `%${searchTerm}%` } },
                { email: { [Op.like]: `%${searchTerm}%` } },
                { phone: { [Op.like]: `%${searchTerm}%` } },
                { company_name: { [Op.like]: `%${searchTerm}%` } },
            ];
        }

        const customers = await Customer.findAll({
            where,
            attributes: [
                "id",
                "name",
                "email",
                "phone",
                "company_name",
                "city",
                "country",
            ],
            order: [["created_at", "DESC"]],
            limit: 20,
        });

        return {
            success: true,
            message: customers.length
                ? "Customers retrieved successfully."
                : "No matching customers found.",
            total: customers.length,
            customers: customers.map((customer) =>
                customer.toJSON()
            ),
        };
    } catch (error) {
        console.error("Assistant customer search error:", error);
        throw error;
    }
};

module.exports = {
    searchCustomers,
};
