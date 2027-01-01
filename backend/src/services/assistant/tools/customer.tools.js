const { Op } = require("sequelize");
const { Customer, Business } = require("../../../models");

const getUserBusiness = async (userId) => {
    if (!userId) {
        throw new Error("Authenticated user is required");
    }
    return Business.findOne({ where: { user_id: userId } });
};

const formatCustomer = (customer) => {
    const data = customer.toJSON ? customer.toJSON() : customer;
    return {
        id: data.id,
        name: data.name,
        email: data.email || null,
        phone: data.phone || null,
        company_name: data.company_name || null,
        address: data.address || null,
        city: data.city || null,
        state: data.state || null,
        country: data.country || null,
        tax_number: data.tax_number || null,
        notes: data.notes || null,
    };
};

const searchCustomers = async ({ userId, query = "" }) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found.", customers: [] };
    }

    const searchTerm = typeof query === "string" ? query.trim().slice(0, 150) : "";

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
        attributes: ["id", "name", "email", "phone", "company_name", "city", "state", "country", "tax_number"],
        order: [["created_at", "DESC"]],
        limit: 20,
    });

    return {
        success: true,
        message: customers.length
            ? "Customers retrieved successfully."
            : "No matching customers found.",
        total: customers.length,
        customers: customers.map(formatCustomer),
    };
};

const createCustomer = async ({
    userId,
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
}) => {
    const business = await getUserBusiness(userId);
    if (!business) {
        return { success: false, message: "Business not found." };
    }

    const cleanName = String(name || "").trim();
    if (!cleanName) {
        return { success: false, message: "Customer name is required." };
    }

    const customer = await Customer.create({
        business_id: business.id,
        name: cleanName,
        email: email ? String(email).trim() : null,
        phone: phone ? String(phone).trim() : null,
        company_name: company_name ? String(company_name).trim() : null,
        address: address ? String(address).trim() : null,
        city: city ? String(city).trim() : null,
        state: state ? String(state).trim() : null,
        country: country ? String(country).trim() : null,
        tax_number: tax_number ? String(tax_number).trim() : null,
        notes: notes ? String(notes).trim() : null,
        is_active: true,
    });

    return {
        success: true,
        message: `Customer "${customer.name}" created successfully.`,
        customer: formatCustomer(customer),
    };
};

const updateCustomer = async ({
    userId,
    customer_id,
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

    const updates = {};
    if (name !== undefined && String(name).trim()) updates.name = String(name).trim();
    if (email !== undefined) updates.email = email ? String(email).trim() : null;
    if (phone !== undefined) updates.phone = phone ? String(phone).trim() : null;
    if (company_name !== undefined) updates.company_name = company_name ? String(company_name).trim() : null;
    if (address !== undefined) updates.address = address ? String(address).trim() : null;
    if (city !== undefined) updates.city = city ? String(city).trim() : null;
    if (state !== undefined) updates.state = state ? String(state).trim() : null;
    if (country !== undefined) updates.country = country ? String(country).trim() : null;
    if (tax_number !== undefined) updates.tax_number = tax_number ? String(tax_number).trim() : null;
    if (notes !== undefined) updates.notes = notes ? String(notes).trim() : null;

    if (Object.keys(updates).length === 0) {
        return { success: false, message: "No fields provided to update." };
    }

    await customer.update(updates);

    return {
        success: true,
        message: `Customer "${customer.name}" updated successfully.`,
        customer: formatCustomer(customer),
    };
};

const findCustomerForDelete = async ({ userId, customer_id }) => {
    const business = await getUserBusiness(userId);
    if (!business) return null;
    return Customer.findOne({
        where: {
            id: Number(customer_id),
            business_id: business.id,
            is_active: true,
        },
    });
};

const deleteCustomer = async ({ userId, customer_id }) => {
    const customer = await findCustomerForDelete({ userId, customer_id });
    if (!customer) {
        return { success: false, message: "Customer not found or already deleted." };
    }

    await customer.update({ is_active: false });

    return {
        success: true,
        message: `Customer "${customer.name}" deleted successfully.`,
        deletedCustomerId: customer.id,
    };
};

module.exports = {
    searchCustomers,
    createCustomer,
    updateCustomer,
    findCustomerForDelete,
    deleteCustomer,
};