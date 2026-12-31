
const { ai, model } = require("./gemini.service");
const { assistantInstructions } = require("./instructions");
const { customerTools } = require("./toolRegistry");
const { searchCustomers } = require("./tools/customer.tools");

const executeTool = async (name, args, userId) => {
    switch (name) {
        case "search_customers":
            return await searchCustomers({
                userId,
                query: args.query || "",
            });

        default:
            throw new Error(`Unknown assistant tool: ${name}`);
    }
};

const runAgent = async ({ message, userId }) => {
    if (!message || typeof message !== "string" || !message.trim()) {
        throw new Error("A valid message is required.");
    }

    if (!userId) {
        throw new Error("Authenticated user is required.");
    }

    // Keep conversation history within this request.
    const history = [
        {
            type: "user_input",
            content: [
                {
                    type: "text",
                    text: message.trim(),
                },
            ],
        },
    ];

    let interaction = await ai.interactions.create({
        model,
        input: history,
        tools: customerTools,
        system_instruction: assistantInstructions,
        store: false,
    });

    // Allow a maximum of three tool-execution rounds.
    for (let round = 0; round < 3; round++) {
        const functionCalls = (interaction.steps || []).filter(
            (step) => step.type === "function_call"
        );

        if (functionCalls.length === 0) {
            return {
                reply:
                    interaction.output_text ||
                    "I'm sorry, I couldn't generate a response.",
            };
        }

        // Preserve the model-generated steps.
        history.push(...interaction.steps);

        for (const call of functionCalls) {
            if (call.name !== "search_customers") {
                throw new Error("Unsupported assistant tool requested.");
            }

            const args =
                typeof call.arguments === "string"
                    ? JSON.parse(call.arguments)
                    : call.arguments || {};

            const result = await executeTool(
                call.name,
                args,
                userId
            );

            // Gemini expects function results as content blocks.
            history.push({
                type: "function_result",
                call_id: call.id,
                name: call.name,
                result: [
                    {
                        type: "text",
                        text: JSON.stringify(result),
                    },
                ],
            });
        }

        // Ask Gemini to generate the final response using tool results.
        interaction = await ai.interactions.create({
            model,
            input: history,
            tools: customerTools,
            system_instruction: assistantInstructions,
            store: false,
        });
    }

    return {
        reply:
            interaction.output_text ||
            "I couldn't complete that request. Please try again.",
    };
};

module.exports = {
    runAgent,
};
