const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Business = sequelize.define(
    "Business",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        business_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        phone: {
            type: DataTypes.STRING(30),
            allowNull: true,
        },

        address: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        city: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        state: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        country: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        tax_number: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        currency: {
            type: DataTypes.STRING(10),
            allowNull: false,
            defaultValue: "INR",
        },

        invoice_prefix: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: "INV",
        },

        payment_provider: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

        payment_account_id: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        payment_account_status: {
            type: DataTypes.ENUM(
                "not_connected",
                "pending",
                "connected",
                "disconnected"
            ),
            allowNull: false,
            defaultValue: "not_connected",
        }
    },
    {
        tableName: "businesses",
        timestamps: true,
        underscored: true,
    }
);

module.exports = Business;