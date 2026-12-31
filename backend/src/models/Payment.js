const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Payment = sequelize.define(
    "Payment",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        business_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        invoice_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        payment_account_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        provider: {
            type: DataTypes.STRING(50),
            allowNull: false,
            defaultValue: "razorpay",
        },

        order_id: {
            type: DataTypes.STRING(120),
            allowNull: true,
        },

        // Unique transaction ID prevents double-recording when /verify and webhook both fire
        transaction_id: {
            type: DataTypes.STRING(120),
            allowNull: false,
            unique: true,
        },

        amount: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
        },

        currency: {
            type: DataTypes.STRING(10),
            allowNull: false,
            defaultValue: "INR",
        },

        method: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

        status: {
            type: DataTypes.ENUM("captured", "failed", "refunded"),
            allowNull: false,
            defaultValue: "captured",
        },

        paid_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },

        raw_payload: {
            type: DataTypes.JSON,
            allowNull: true,
        },
    },
    {
        tableName: "payments",
        timestamps: true,
        underscored: true,
    }
);

module.exports = Payment;