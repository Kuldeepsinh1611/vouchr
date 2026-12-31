const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const PaymentAccount = sequelize.define(
    "PaymentAccount",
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

        provider: {
            type: DataTypes.ENUM("razorpay", "paypal", "stripe"),
            allowNull: false,
        },

        // Keeps the model ready to switch from BYOG api_key to Partner OAuth seamlessly
        auth_type: {
            type: DataTypes.ENUM("api_key", "oauth"),
            allowNull: false,
            defaultValue: "api_key",
        },

        mode: {
            type: DataTypes.ENUM("test", "live"),
            allowNull: false,
            defaultValue: "test",
        },

        key_id: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        account_id: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        // AES-256-GCM encrypted JSON: { key_secret } or { access_token, refresh_token }
        encrypted_credentials: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        encrypted_webhook_secret: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        webhook_token: {
            type: DataTypes.STRING(64),
            allowNull: true,
            unique: true,
        },

        status: {
            type: DataTypes.ENUM("connected", "pending", "disconnected"),
            allowNull: false,
            defaultValue: "disconnected",
        },

        is_default: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },

        last_verified_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        tableName: "payment_accounts",
        timestamps: true,
        underscored: true,
    }
);

module.exports = PaymentAccount;