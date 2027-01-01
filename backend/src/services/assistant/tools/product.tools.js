const { Op } = require("sequelize");
const { Product, Business } = require("../../../models");

const getUserBusiness = async (userId) => {
    if (!userId) {
        throw new Error("Authenticated user is required");
    }
    return Business.findOne({ where: { user_id: userId } });
};

const formatProduct = (product) => {
    const data = product.toJSON ? product.toJSON() : product;
    return {
        id: data.id,
        name: data.name,
        description: data.description || null,
        price: Number(data.price || 0),
        unit: data.unit || "unit",
        tax_rate: Number(data.tax_rate || 0),
    };
};

const searchProducts = async ({ userId, query = "" }) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found.", products: [] };
    }

    const searchTerm = typeof query === "string" ? query.trim().slice(0, 150) : "";

    const where = {
        business_id: business.id,
        is_active: true,
    };

    if (searchTerm) {
        where[Op.or] = [
            { name: { [Op.like]: `%${searchTerm}%` } },
            { description: { [Op.like]: `%${searchTerm}%` } },
            { unit: { [Op.like]: `%${searchTerm}%` } },
        ];
    }

    const products = await Product.findAll({
        where,
        attributes: ["id", "name", "description", "price", "unit", "tax_rate"],
        order: [["created_at", "DESC"]],
        limit: 20,
    });

    return {
        success: true,
        message: products.length
            ? "Products retrieved successfully."
            : "No matching products found.",
        total: products.length,
        products: products.map(formatProduct),
    };
};

const createProduct = async ({
    userId,
    name,
    description,
    price,
    unit = "unit",
    tax_rate = 0,
}) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const cleanName = String(name || "").trim();
    if (!cleanName) {
        return { success: false, message: "Product name is required." };
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return { success: false, message: "Price must be a valid non-negative number." };
    }

    const numericTax = Number(tax_rate || 0);
    if (!Number.isFinite(numericTax) || numericTax < 0 || numericTax > 100) {
        return { success: false, message: "Tax rate must be between 0 and 100." };
    }

    const product = await Product.create({
        business_id: business.id,
        name: cleanName,
        description: description ? String(description).trim() : null,
        price: numericPrice,
        unit: unit ? String(unit).trim() : "unit",
        tax_rate: numericTax,
        is_active: true,
    });

    return {
        success: true,
        message: `Product "${product.name}" created successfully.`,
        product: formatProduct(product),
    };
};

const updateProduct = async ({
    userId,
    product_id,
    name,
    description,
    price,
    unit,
    tax_rate,
}) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const product = await Product.findOne({
        where: {
            id: Number(product_id),
            business_id: business.id,
            is_active: true,
        },
    });

    if (!product) {
        return { success: false, message: "Product not found." };
    }

    const updates = {};
    if (name !== undefined && String(name).trim()) updates.name = String(name).trim();
    if (description !== undefined) updates.description = description ? String(description).trim() : null;
    if (unit !== undefined && String(unit).trim()) updates.unit = String(unit).trim();

    if (price !== undefined) {
        const numericPrice = Number(price);
        if (!Number.isFinite(numericPrice) || numericPrice < 0) {
            return { success: false, message: "Price must be a valid non-negative number." };
        }
        updates.price = numericPrice;
    }

    if (tax_rate !== undefined) {
        const numericTax = Number(tax_rate);
        if (!Number.isFinite(numericTax) || numericTax < 0 || numericTax > 100) {
            return { success: false, message: "Tax rate must be between 0 and 100." };
        }
        updates.tax_rate = numericTax;
    }

    if (Object.keys(updates).length === 0) {
        return { success: false, message: "No fields provided to update." };
    }

    await product.update(updates);

    return {
        success: true,
        message: `Product "${product.name}" updated successfully.`,
        product: formatProduct(product),
    };
};

const findProductForDelete = async ({ userId, product_id }) => {
    const business = await getUserBusiness(userId);
    if (!business) return null;
    return Product.findOne({
        where: {
            id: Number(product_id),
            business_id: business.id,
            is_active: true,
        },
    });
};

const deleteProduct = async ({ userId, product_id }) => {
    const product = await findProductForDelete({ userId, product_id });
    if (!product) {
        return { success: false, message: "Product not found or already deleted." };
    }

    await product.update({ is_active: false });

    return {
        success: true,
        message: `Product "${product.name}" deleted successfully.`,
        deletedProductId: product.id,
    };
};

module.exports = {
    searchProducts,
    createProduct,
    updateProduct,
    findProductForDelete,
    deleteProduct,
};