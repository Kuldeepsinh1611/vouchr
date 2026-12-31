const express = require("express");

const {
    getPaymentAccount,
    connectPaymentAccount,
    disconnectPaymentAccount,
    getRazorpayAccount,
    saveRazorpayAccount,
    disconnectRazorpayAccount,
} = require("../controllers/paymentAccount.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

// Existing PayPal endpoints
router.get("/", authenticate, getPaymentAccount);
router.post("/connect", authenticate, connectPaymentAccount);
router.post("/disconnect", authenticate, disconnectPaymentAccount);

// Razorpay BYOG endpoints
router.get("/razorpay", authenticate, getRazorpayAccount);
router.post("/razorpay", authenticate, saveRazorpayAccount);
router.delete("/razorpay", authenticate, disconnectRazorpayAccount);

module.exports = router;