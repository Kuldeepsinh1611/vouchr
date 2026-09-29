const { Business } = require("../models");

const createBusiness = async (req, res) => {
    try {
        const {
            business_name,
            email,
            phone,
            address,
            city,
            state,
            country,
            tax_number,
            currency,
            invoice_prefix,
        } = req.body;

        if (!business_name) {
            return res.status(400).json({
                success: false,
                message: "Business name is required",
            });
        }

        const existingBusiness = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (existingBusiness) {
            return res.status(409).json({
                success: false,
                message: "Business already exists",
            });
        }

        const business = await Business.create({
            user_id: req.user.id,
            business_name,
            email,
            phone,
            address,
            city,
            state,
            country,
            tax_number,
            currency: currency || "INR",
            invoice_prefix: invoice_prefix || "INV",
        });

        return res.status(201).json({
            success: true,
            message: "Business created successfully",
            data: {
                business,
            },
        });
    } catch (error) {
        console.error("Create business error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const getMyBusiness = async (req, res) => {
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

        return res.status(200).json({
            success: true,
            message: "Business details fetched successfully",
            data: {
                business,
            },
        });
    } catch (error) {
        console.error("Get business error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

module.exports = {
    createBusiness,
    getMyBusiness,
};