const express = require("express");

const {
    createInvoice,
    getInvoices,
    getInvoiceById,
    updateInvoiceStatus,
    updateInvoice,
    downloadInvoicePdf,
    sendInvoiceEmail,
} = require("../controllers/invoice.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/", authenticate, createInvoice);
router.get("/", authenticate, getInvoices);
router.post("/:id/send", authenticate, sendInvoiceEmail);
router.get("/:id", authenticate, getInvoiceById);
router.get("/:id/pdf", authenticate, downloadInvoicePdf);
router.put("/:id", authenticate, updateInvoice);
router.patch("/:id/status", authenticate, updateInvoiceStatus);

module.exports = router;