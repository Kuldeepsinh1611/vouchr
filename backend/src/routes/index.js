const express = require("express");

const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const businessRoutes = require("./business.routes");
const customerRoutes = require("./customer.routes");
const productRoutes = require("./product.routes");
const invoiceRoutes = require("./invoice.routes");
const paymentAccountRoutes = require("./paymentAccount.routes");
const dashboardRoutes = require("./dashboard.routes");
const assistantRoutes = require("./assistant.routes");
const publicPaymentRoutes = require("./publicPayment.routes");
const webhookRoutes = require("./webhook.routes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/business", businessRoutes);
router.use("/business/payment-account", paymentAccountRoutes);
router.use("/customers", customerRoutes);
router.use("/products", productRoutes);
router.use("/invoices", invoiceRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/assistant", assistantRoutes);
router.use("/public", publicPaymentRoutes);
router.use("/webhooks", webhookRoutes);

module.exports = router;