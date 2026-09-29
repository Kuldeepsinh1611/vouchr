const express = require("express");

const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const businessRoutes = require("./business.routes");
const customerRoutes = require("./customer.routes");
const productRoutes = require("./product.routes");
const invoiceRoutes = require("./invoice.routes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/business", businessRoutes);
router.use("/customers", customerRoutes);
router.use("/products", productRoutes);
router.use("/invoices", invoiceRoutes);

module.exports = router;