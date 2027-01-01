const { Sequelize } = require("sequelize");

const useSsl = process.env.DB_SSL === "true";

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        dialect: "mysql",
        logging: false,
        ...(useSsl && {
            dialectOptions: {
                ssl: {
                    minVersion: "TLSv1.2",
                    rejectUnauthorized: true,
                },
            },
        }),
    }
);

const connectDatabase = async () => {
    try {
        await sequelize.authenticate();

        console.log("MySQL database connected successfully");
    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
};

module.exports = {
    sequelize,
    connectDatabase,
};