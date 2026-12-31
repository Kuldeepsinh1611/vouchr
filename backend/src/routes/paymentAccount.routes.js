const express = require("express");

const {
    getPaymentAccount,
    connectPaymentAccount,
    disconnectPaymentAccount,
} = require("../controllers/paymentAccount.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.get(
    "/",
    authenticate,
    getPaymentAccount
);

router.post(
    "/connect",
    authenticate,
    connectPaymentAccount
);

router.post(
    "/disconnect",
    authenticate,
    disconnectPaymentAccount
);

module.exports = router;