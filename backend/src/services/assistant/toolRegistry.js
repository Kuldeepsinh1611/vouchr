
const customerTools = [
    {
        type: "function",
        name: "search_customers",
        description:
            "Search for active customers belonging to the authenticated Vouchr user's business. Use this when the user asks to see, find, or search their customers. Leave query empty to retrieve the latest customers.",
        parameters: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description:
                        "Optional search text. Can be a customer name, email, phone number, or company name. Use an empty string to retrieve all active customers.",
                },
            },
            required: ["query"],
        },
    },
];

module.exports = {
    customerTools,
};
