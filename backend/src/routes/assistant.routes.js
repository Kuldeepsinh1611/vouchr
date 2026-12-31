
const express = require("express");

const {
    chatWithAssistant,
} = require("../controllers/assistant.controller");

const {
    authenticate,
} = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/chat", authenticate, chatWithAssistant);

module.exports = router;
