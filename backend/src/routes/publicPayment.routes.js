const express = require("express");
const {
    getPublicInvoice,
    createPublicRazorpayOrder,
    verifyPublicRazorpayPayment,
} = require("../controllers/publicPayment.controller");

const router = express.Router();

router.get("/invoices/:token", getPublicInvoice);
router.post("/invoices/:token/razorpay/order", createPublicRazorpayOrder);
router.post("/invoices/:token/razorpay/verify", verifyPublicRazorpayPayment);

module.exports = router;