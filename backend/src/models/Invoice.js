const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Invoice = sequelize.define(
    "Invoice",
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

        customer_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        invoice_number: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        issue_date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },

        due_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },

        status: {
            type: DataTypes.ENUM(
                "draft",
                "sent",
                "pending",
                "paid",
                "overdue",
                "cancelled"
            ),
            allowNull: false,
            defaultValue: "draft",
        },

        subtotal: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            defaultValue: 0,
        },

        tax_amount: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            defaultValue: 0,
        },

        discount_amount: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            defaultValue: 0,
        },

        total_amount: {
            type: DataTypes.DECIMAL(12, 2),
            allowNull: false,
            defaultValue: 0,
        },

        pdf_url: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },

        public_token: {
            type: DataTypes.STRING(64),
            allowNull: true,
            unique: true,
        },

        notes: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        terms: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    },
    {
        tableName: "invoices",
        timestamps: true,
        underscored: true,
    }
);

module.exports = Invoice;