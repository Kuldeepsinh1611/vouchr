const { Product, Business } = require("../models");

const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            unit,
            tax_rate,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Product name is required",
            });
        }

        if (price === undefined || price === null || price === "") {
            return res.status(400).json({
                success: false,
                message: "Product price is required",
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

        const product = await Product.create({
            business_id: business.id,
            name,
            description,
            price,
            unit: unit || "unit",
            tax_rate: tax_rate || 0,
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            data: {
                product,
            },
        });
    } catch (error) {
        console.error("Create product error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const getProducts = async (req, res) => {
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

        const products = await Product.findAll({
            where: {
                business_id: business.id,
                is_active: true,
            },
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Products fetched successfully",
            data: {
                products,
            },
        });
    } catch (error) {
        console.error("Get products error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            description,
            price,
            unit,
            tax_rate,
        } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Product name is required",
            });
        }

        if (price === undefined || price === null || price === "") {
            return res.status(400).json({
                success: false,
                message: "Product price is required",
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

        const product = await Product.findOne({
            where: {
                id,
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

        await product.update({
            name,
            description,
            price,
            unit: unit || "unit",
            tax_rate: tax_rate || 0,
        });

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: {
                product,
            },
        });
    } catch (error) {
        console.error("Update product error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

const deleteProduct = async (req, res) => {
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

        const product = await Product.findOne({
            where: {
                id,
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

        await product.update({
            is_active: false,
        });

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
        });
    } catch (error) {
        console.error("Delete product error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

module.exports = {
    createProduct,
    getProducts,
    updateProduct,
    deleteProduct,
};