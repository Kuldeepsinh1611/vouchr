const assistantTools = [
    // Navigation & Summary
    {
        type: "function",
        name: "navigate_to",
        description:
            "Navigate the Vouchr web app to a specific page. Use whenever the user asks to go to, open, or show a section or specific invoice.",
        parameters: {
            type: "object",
            properties: {
                page: {
                    type: "string",
                    description:
                        "One of: dashboard, customers, products, invoices, create_invoice, invoice_detail, edit_invoice, settings.",
                },
                invoice_id: {
                    type: "number",
                    description: "Optional invoice ID when opening invoice_detail or edit_invoice.",
                },
                invoice_number: {
                    type: "string",
                    description: "Optional invoice number (e.g. INV-0001) when opening invoice_detail or edit_invoice.",
                },
            },
            required: ["page"],
        },
    },
    {
        type: "function",
        name: "get_business_summary",
        description:
            "Get high-level business metrics: total customers, products, invoices (paid, pending, overdue, draft), total revenue, and outstanding amount.",
        parameters: {
            type: "object",
            properties: {},
        },
    },

    // Customers CRUD
    {
        type: "function",
        name: "search_customers",
        description:
            "Search active customers by name, email, phone, or company name. Pass an empty string to list the latest customers.",
        parameters: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Search text, or empty string for all active customers.",
                },
            },
            required: ["query"],
        },
    },
    {
        type: "function",
        name: "create_customer",
        description: "Create a new customer record in Vouchr.",
        parameters: {
            type: "object",
            properties: {
                name: { type: "string", description: "Customer full name (required)." },
                email: { type: "string", description: "Email address." },
                phone: { type: "string", description: "Phone number." },
                company_name: { type: "string", description: "Company name." },
                address: { type: "string", description: "Street address." },
                city: { type: "string", description: "City." },
                state: { type: "string", description: "State." },
                country: { type: "string", description: "Country." },
                tax_number: { type: "string", description: "GST / Tax ID." },
                notes: { type: "string", description: "Optional notes." },
            },
            required: ["name"],
        },
    },
    {
        type: "function",
        name: "update_customer",
        description: "Update an existing customer. Always search first to get the exact customer_id.",
        parameters: {
            type: "object",
            properties: {
                customer_id: { type: "number", description: "Exact customer ID." },
                name: { type: "string" },
                email: { type: "string" },
                phone: { type: "string" },
                company_name: { type: "string" },
                address: { type: "string" },
                city: { type: "string" },
                state: { type: "string" },
                country: { type: "string" },
                tax_number: { type: "string" },
                notes: { type: "string" },
            },
            required: ["customer_id"],
        },
    },
    {
        type: "function",
        name: "delete_customer",
        description:
            "Request deletion (soft-delete) of a customer. This queues a confirmation step before removing the customer. Always search first to get the exact customer_id.",
        parameters: {
            type: "object",
            properties: {
                customer_id: { type: "number", description: "Exact customer ID to delete." },
            },
            required: ["customer_id"],
        },
    },

    // Products CRUD
    {
        type: "function",
        name: "search_products",
        description:
            "Search active products/services by name, description, or unit. Pass empty string to list all active products.",
        parameters: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Search text, or empty string to list latest products.",
                },
            },
            required: ["query"],
        },
    },
    {
        type: "function",
        name: "create_product",
        description: "Create a new product or service in Vouchr.",
        parameters: {
            type: "object",
            properties: {
                name: { type: "string", description: "Product/service name (required)." },
                description: { type: "string", description: "Optional description." },
                price: { type: "number", description: "Unit price (required, >= 0)." },
                unit: { type: "string", description: "Unit label, e.g. unit, hour, project, kg." },
                tax_rate: { type: "number", description: "GST/tax percentage (0–100)." },
            },
            required: ["name", "price"],
        },
    },
    {
        type: "function",
        name: "update_product",
        description: "Update an existing product/service. Always search first to get the exact product_id.",
        parameters: {
            type: "object",
            properties: {
                product_id: { type: "number", description: "Exact product ID." },
                name: { type: "string" },
                description: { type: "string" },
                price: { type: "number" },
                unit: { type: "string" },
                tax_rate: { type: "number" },
            },
            required: ["product_id"],
        },
    },
    {
        type: "function",
        name: "delete_product",
        description:
            "Request deletion (soft-delete) of a product/service. This queues a confirmation step before deleting. Always search first to get the exact product_id.",
        parameters: {
            type: "object",
            properties: {
                product_id: { type: "number", description: "Exact product ID to delete." },
            },
            required: ["product_id"],
        },
    },

    // Invoices CRUD, Send & Payment Link
    {
        type: "function",
        name: "search_invoices",
        description:
            "Search invoices by invoice number, customer name, company name, or status. Pass empty strings for latest invoices.",
        parameters: {
            type: "object",
            properties: {
                query: { type: "string", description: "Optional search text (invoice number or customer name)." },
                status: {
                    type: "string",
                    description: "Optional filter: draft, sent, pending, paid, overdue, cancelled.",
                },
            },
            required: ["query"],
        },
    },
    {
        type: "function",
        name: "get_invoice_details",
        description: "Get full details (items, totals, customer, payment URL) for one invoice.",
        parameters: {
            type: "object",
            properties: {
                invoice_id: { type: "number" },
                invoice_number: { type: "string" },
            },
        },
    },
    {
        type: "function",
        name: "create_invoice",
        description:
            "Create a new draft invoice. Always search customer and products first so IDs, prices, and tax rates are accurate.",
        parameters: {
            type: "object",
            properties: {
                customer_id: { type: "number", description: "Exact customer ID (required)." },
                issue_date: { type: "string", description: "YYYY-MM-DD (defaults to today)." },
                due_date: { type: "string", description: "Optional due date YYYY-MM-DD." },
                notes: { type: "string" },
                terms: { type: "string" },
                items: {
                    type: "array",
                    description: "Invoice line items (at least one).",
                    items: {
                        type: "object",
                        properties: {
                            product_id: { type: "number", description: "Optional product ID to pull defaults from." },
                            description: { type: "string", description: "Item name/description." },
                            quantity: { type: "number", description: "Quantity (> 0)." },
                            unit_price: { type: "number", description: "Price per unit (>= 0)." },
                            tax_rate: { type: "number", description: "Tax percent (0–100)." },
                        },
                        required: ["quantity"],
                    },
                },
            },
            required: ["customer_id", "items"],
        },
    },
    {
        type: "function",
        name: "update_invoice",
        description: "Update an unpaid, non-cancelled invoice's dates, notes, terms, customer, or line items.",
        parameters: {
            type: "object",
            properties: {
                invoice_id: { type: "number" },
                invoice_number: { type: "string" },
                customer_id: { type: "number" },
                issue_date: { type: "string" },
                due_date: { type: "string" },
                notes: { type: "string" },
                terms: { type: "string" },
                items: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: {
                            product_id: { type: "number" },
                            description: { type: "string" },
                            quantity: { type: "number" },
                            unit_price: { type: "number" },
                            tax_rate: { type: "number" },
                        },
                        required: ["quantity"],
                    },
                },
            },
        },
    },
    {
        type: "function",
        name: "update_invoice_status",
        description: "Change an invoice's status (draft, sent, pending, paid, overdue). To cancel, use cancel_invoice so confirmation runs.",
        parameters: {
            type: "object",
            properties: {
                invoice_id: { type: "number" },
                invoice_number: { type: "string" },
                status: {
                    type: "string",
                    description: "One of: draft, sent, pending, paid, overdue.",
                },
            },
            required: ["status"],
        },
    },
    {
        type: "function",
        name: "cancel_invoice",
        description: "Request cancelling an invoice. Queues a confirmation step before cancelling.",
        parameters: {
            type: "object",
            properties: {
                invoice_id: { type: "number" },
                invoice_number: { type: "string" },
            },
        },
    },
    {
        type: "function",
        name: "send_invoice_email",
        description:
            "Generate the invoice PDF with the online payment link and email it directly to the customer. Executes immediately when asked.",
        parameters: {
            type: "object",
            properties: {
                invoice_id: { type: "number" },
                invoice_number: { type: "string" },
            },
        },
    },
    {
        type: "function",
        name: "get_invoice_payment_link",
        description: "Get and copy the customer's public /pay/:token payment link for an invoice.",
        parameters: {
            type: "object",
            properties: {
                invoice_id: { type: "number" },
                invoice_number: { type: "string" },
            },
        },
    },

    // Confirmation Resolution (Voice "yes" / "no")
    {
        type: "function",
        name: "confirm_pending_action",
        description:
            "Execute the currently pending delete/cancel confirmation ONLY after the user explicitly confirms (e.g. yes, confirm, go ahead, haan delete karo).",
        parameters: {
            type: "object",
            properties: {},
        },
    },
    {
        type: "function",
        name: "cancel_pending_action",
        description:
            "Cancel and discard the currently pending delete/cancel confirmation when the user declines (e.g. no, stop, cancel, nahi).",
        parameters: {
            type: "object",
            properties: {},
        },
    },
];

module.exports = {
    assistantTools,
};