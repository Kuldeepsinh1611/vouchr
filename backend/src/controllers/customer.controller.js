const { Customer, Business } = require("../models");

const createCustomer = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            company_name,
            address,
            city,
            state,
            country,
            tax_number,
            notes,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Customer name is required",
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

        const customer = await Customer.create({
            business_id: business.id,
            name,
            email,
            phone,
            company_name,
            address,
            city,
            state,
            country,
            tax_number,
            notes,
        });

        return res.status(201).json({
            success: true,
            message: "Customer created successfully",
            data: {
                customer,
            },
        });
    } catch (error) {
        console.error("Create customer error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const getCustomers = async (req, res) => {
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

        const customers = await Customer.findAll({
            where: {
                business_id: business.id,
                is_active: true,
            },
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Customers fetched successfully",
            data: {
                customers,
            },
        });
    } catch (error) {
        console.error("Get customers error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const updateCustomer = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            email,
            phone,
            company_name,
            address,
            city,
            state,
            country,
            tax_number,
            notes,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Customer name is required",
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
                id,
                business_id: business.id,
            },
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        await customer.update({
            name,
            email,
            phone,
            company_name,
            address,
            city,
            state,
            country,
            tax_number,
            notes,
        });

        return res.status(200).json({
            success: true,
            message: "Customer updated successfully",
            data: {
                customer,
            },
        });
    } catch (error) {
        console.error("Update customer error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const deleteCustomer = async (req, res) => {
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

        const customer = await Customer.findOne({
            where: {
                id,
                business_id: business.id,
            },
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        await customer.update({
            is_active: false,
        });

        return res.status(200).json({
            success: true,
            message: "Customer deleted successfully",
        });
    } catch (error) {
        console.error("Delete customer error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

module.exports = {
    createCustomer,
    updateCustomer,
    getCustomers,
    deleteCustomer,
};