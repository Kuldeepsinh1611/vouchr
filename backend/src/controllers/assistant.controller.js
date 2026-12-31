
const { runAgent } = require("../services/assistant/agent.service");

const chatWithAssistant = async (req, res) => {
    try {
        const { message } = req.body;

        if (
            typeof message !== "string" ||
            !message.trim()
        ) {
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
        });

        return res.status(200).json({
            success: true,
            message: "Assistant response generated successfully.",
            data: {
                reply: result.reply,
            },
        });
    } catch (error) {
        console.error("Vouchr assistant error:", error);

        return res.status(500).json({
            success: false,
            message: "The assistant could not process your request. Please try again.",
        });
    }
};

module.exports = {
    chatWithAssistant,
};
