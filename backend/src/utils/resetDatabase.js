// resetDbOnce.js
const { Sequelize } = require("sequelize");

const resetDatabase = async () => {
  const rootSequelize = new Sequelize(
    null,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      dialect: "mysql",
      logging: false,
    }
  );

  try {
    await rootSequelize.query("DROP DATABASE IF EXISTS `vouchr`;");
    await rootSequelize.query("CREATE DATABASE `vouchr`;");
    console.log("🧹 Database reset successfully");
  } catch (err) {
    console.error("❌ Error resetting database:", err);
    process.exit(1);
  } finally {
    await rootSequelize.close();
  }
};

module.exports = resetDatabase;
