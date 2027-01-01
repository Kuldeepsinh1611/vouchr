const {
    runAgent,
    confirmPendingActionById,
    cancelPendingActionById,
} = require("../services/assistant/agent.service");

const chatWithAssistant = async (req, res) => {
    try {
        const { message, history = [], currentPath = "/" } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a message.",
            });
        }

        if (message.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Message cannot exceed 2000 characters.",
            });
        }

        const result = await runAgent({
            message: message.trim(),
            userId: req.user.id,
            history: Array.isArray(history) ? history.slice(-12) : [],
            currentPath: typeof currentPath === "string" ? currentPath : "/",
        });

        return res.status(200).json({
            success: true,
            message: "Assistant response generated successfully.",
            data: {
                reply: result.reply,
                clientActions: result.clientActions || [],
                pendingConfirmation: result.pendingConfirmation || null,
            },
        });
    } catch (error) {
        console.error("Vouchr assistant error:", error);

        const statusCode = error.statusCode || error.status || 500;
        let userMessage = "The assistant could not process your request. Please try again.";

        if (error.code === "GEMINI_API_KEY_MISSING") {
            userMessage = "GEMINI_API_KEY is not configured in backend .env yet.";
        } else if (statusCode === 503) {
            userMessage =
                "The AI service is temporarily experiencing high demand. Please try again in a few seconds.";
        } else if (statusCode === 429) {
            userMessage =
                "Too many requests right now. Please wait a moment and try again.";
        }

        return res.status(statusCode).json({
            success: false,
            message: userMessage,
        });
    }
};

const confirmAssistantAction = async (req, res) => {
    try {
        const { actionId } = req.body;
        if (!actionId) {
            return res.status(400).json({
                success: false,
                message: "Confirmation actionId is required.",
            });
        }

        const result = await confirmPendingActionById({
            userId: req.user.id,
            actionId,
        });

        return res.status(200).json({
            success: result.success,
            message: result.reply,
            data: {
                reply: result.reply,
                clientActions: result.clientActions || [],
                pendingConfirmation: null,
            },
        });
    } catch (error) {
        console.error("Confirm assistant action error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to execute confirmed action.",
        });
    }
};

const cancelAssistantAction = async (req, res) => {
    try {
        const { actionId } = req.body;
        if (!actionId) {
            return res.status(400).json({
                success: false,
                message: "Confirmation actionId is required.",
            });
        }

        const result = await cancelPendingActionById({
            userId: req.user.id,
            actionId,
        });

        return res.status(200).json({
            success: result.success,
            message: result.reply,
            data: {
                reply: result.reply,
                clientActions: [],
                pendingConfirmation: null,
            },
        });
    } catch (error) {
        console.error("Cancel assistant action error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to cancel pending action.",
        });
    }
};

module.exports = {
    chatWithAssistant,
    confirmAssistantAction,
    cancelAssistantAction,
};