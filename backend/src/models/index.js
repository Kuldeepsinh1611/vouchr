const User = require("./User");
const Business = require("./Business");
const Customer = require("./Customer");
const Product = require("./Product");
const Invoice = require("./Invoice");
const InvoiceItem = require("./InvoiceItem");
const PaymentAccount = require("./PaymentAccount");
const Payment = require("./Payment");

User.hasOne(Business, {
    foreignKey: "user_id",
    as: "business",
});

Business.belongsTo(User, {
    foreignKey: "user_id",
    as: "user",
});

Business.hasMany(Customer, {
    foreignKey: "business_id",
    as: "customers",
});

Customer.belongsTo(Business, {
    foreignKey: "business_id",
    as: "business",
});

Business.hasMany(Product, {
    foreignKey: "business_id",
    as: "products",
});

Product.belongsTo(Business, {
    foreignKey: "business_id",
    as: "business",
});

Business.hasMany(Invoice, {
    foreignKey: "business_id",
    as: "invoices",
});

Invoice.belongsTo(Business, {
    foreignKey: "business_id",
    as: "business",
});

Customer.hasMany(Invoice, {
    foreignKey: "customer_id",
    as: "invoices",
});

Invoice.belongsTo(Customer, {
    foreignKey: "customer_id",
    as: "customer",
});

Invoice.hasMany(InvoiceItem, {
    foreignKey: "invoice_id",
    as: "items",
});

InvoiceItem.belongsTo(Invoice, {
    foreignKey: "invoice_id",
    as: "invoice",
});

Product.hasMany(InvoiceItem, {
    foreignKey: "product_id",
    as: "invoiceItems",
});

InvoiceItem.belongsTo(Product, {
    foreignKey: "product_id",
    as: "product",
});

Business.hasMany(PaymentAccount, {
    foreignKey: "business_id",
    as: "paymentAccounts",
});

PaymentAccount.belongsTo(Business, {
    foreignKey: "business_id",
    as: "business",
});

Business.hasMany(Payment, {
    foreignKey: "business_id",
    as: "payments",
});

Payment.belongsTo(Business, {
    foreignKey: "business_id",
    as: "business",
});

Invoice.hasMany(Payment, {
    foreignKey: "invoice_id",
    as: "payments",
});

Payment.belongsTo(Invoice, {
    foreignKey: "invoice_id",
    as: "invoice",
});

PaymentAccount.hasMany(Payment, {
    foreignKey: "payment_account_id",
    as: "payments",
});

Payment.belongsTo(PaymentAccount, {
    foreignKey: "payment_account_id",
    as: "paymentAccount",
});

module.exports = {
    User,
    Business,
    Customer,
    Product,
    Invoice,
    InvoiceItem,
    PaymentAccount,
    Payment,
};