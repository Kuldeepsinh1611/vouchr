const express = require("express");

const {
    createInvoice,
    getInvoices,
    getInvoiceById,
    updateInvoiceStatus,
    updateInvoice,
} = require("../controllers/invoice.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/", authenticate, createInvoice);
router.get("/", authenticate, getInvoices);
router.get("/:id", authenticate, getInvoiceById);
router.put("/:id", authenticate, updateInvoice);
router.patch("/:id/status", authenticate, updateInvoiceStatus);

module.exports = router;