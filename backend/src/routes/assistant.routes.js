const express = require("express");

const {
    chatWithAssistant,
    confirmAssistantAction,
    cancelAssistantAction,
} = require("../controllers/assistant.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/chat", authenticate, chatWithAssistant);
router.post("/confirm", authenticate, confirmAssistantAction);
router.post("/cancel", authenticate, cancelAssistantAction);

module.exports = router;