const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Customer = sequelize.define(
    "Customer",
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

        name: {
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

        company_name: {
            type: DataTypes.STRING(150),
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

        notes: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: "customers",
        timestamps: true,
        underscored: true,
    }
);

module.exports = Customer;