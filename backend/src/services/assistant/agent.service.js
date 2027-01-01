const { getGeminiClient } = require("./gemini.service");
const { assistantInstructions } = require("./instructions");
const { assistantTools } = require("./toolRegistry");
const {
    createPendingAction,
    getLatestPendingAction,
    consumePendingAction,
    clearPendingAction,
} = require("./confirmationStore");
const {
    searchCustomers,
    createCustomer,
    updateCustomer,
    findCustomerForDelete,
    deleteCustomer,
} = require("./tools/customer.tools");
const {
    searchProducts,
    createProduct,
    updateProduct,
    findProductForDelete,
    deleteProduct,
} = require("./tools/product.tools");
const {
    searchInvoices,
    getInvoiceDetails,
    createInvoice,
    updateInvoice,
    updateInvoiceStatus,
    findInvoiceForCancel,
    cancelInvoice,
    sendInvoiceByEmail,
    getInvoicePaymentLink,
} = require("./tools/invoice.tools");
const {
    navigateTo,
    getBusinessSummary,
} = require("./tools/navigation.tools");

const executeConfirmedPayload = async ({ entry, userId }) => {
    const clientActions = [];
    let result;

    switch (entry.actionType) {
        case "delete_customer":
            result = await deleteCustomer({
                userId,
                customer_id: entry.payload.customer_id,
            });
            if (result.success) {
                clientActions.push({ type: "REFRESH", entity: "customers" });
                clientActions.push({ type: "REFRESH", entity: "dashboard" });
                clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Customer deleted",
                    message: result.message,
                });
            }
            return { result, clientActions };

        case "delete_product":
            result = await deleteProduct({
                userId,
                product_id: entry.payload.product_id,
            });
            if (result.success) {
                clientActions.push({ type: "REFRESH", entity: "products" });
                clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Product deleted",
                    message: result.message,
                });
            }
            return { result, clientActions };

        case "cancel_invoice":
            result = await cancelInvoice({
                userId,
                invoice_id: entry.payload.invoice_id,
            });
            if (result.success) {
                clientActions.push({ type: "REFRESH", entity: "invoices" });
                clientActions.push({ type: "REFRESH", entity: "dashboard" });
                clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Invoice cancelled",
                    message: result.message,
                });
            }
            return { result, clientActions };

        default:
            return {
                result: { success: false, message: "Unsupported confirmation action." },
                clientActions,
            };
    }
};

const confirmPendingActionById = async ({ userId, actionId }) => {
    const entry = consumePendingAction({ id: actionId, userId });
    if (!entry) {
        return {
            success: false,
            reply: "That confirmation expired or was already handled.",
            clientActions: [],
        };
    }

    const { result, clientActions } = await executeConfirmedPayload({ entry, userId });
    return {
        success: result.success,
        reply: result.message || "Done.",
        clientActions,
    };
};

const cancelPendingActionById = async ({ userId, actionId }) => {
    const cleared = clearPendingAction({ id: actionId, userId });
    return {
        success: cleared,
        reply: cleared ? "Okay, cancelled — nothing was changed." : "There is no pending action to cancel.",
        clientActions: [],
    };
};

const buildContextPrompt = ({ message, history = [], pendingAction = null, currentPath = "/" }) => {
    const parts = [];

    parts.push(`[Current app route: ${currentPath}]`);
    parts.push(`[Today's date: ${new Date().toISOString().slice(0, 10)}]`);

    if (pendingAction) {
        parts.push(
            `[Pending confirmation awaiting user yes/no: "${pendingAction.summary}" (type: ${pendingAction.actionType}). If the user clearly agrees, call confirm_pending_action. If they decline, call cancel_pending_action.]`
        );
    }

    if (Array.isArray(history) && history.length > 0) {
        const recent = history
            .slice(-10)
            .filter((item) => item && typeof item.text === "string" && item.text.trim())
            .map((item) => `${item.role === "assistant" ? "Vouchi" : "User"}: ${item.text.trim().slice(0, 400)}`);
        if (recent.length > 0) {
            parts.push("Recent conversation:\n" + recent.join("\n"));
        }
    }

    parts.push(`User message: ${message.trim()}`);
    return parts.join("\n\n");
};

const executeTool = async ({ name, args, userId, state }) => {
    switch (name) {
        case "navigate_to": {
            const res = await navigateTo({
                userId,
                page: args.page,
                invoice_id: args.invoice_id,
                invoice_number: args.invoice_number,
            });
            if (res.success && res.path) {
                state.clientActions.push({ type: "NAVIGATE", path: res.path });
            }
            return res;
        }

        case "get_business_summary":
            return await getBusinessSummary({ userId });

        // Customers
        case "search_customers":
            return await searchCustomers({ userId, query: args.query || "" });

        case "create_customer": {
            const res = await createCustomer({ userId, ...args });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "customers" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Customer created",
                    message: res.message,
                });
            }
            return res;
        }

        case "update_customer": {
            const res = await updateCustomer({ userId, ...args });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "customers" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Customer updated",
                    message: res.message,
                });
            }
            return res;
        }

        case "delete_customer": {
            const customer = await findCustomerForDelete({
                userId,
                customer_id: args.customer_id,
            });
            if (!customer) {
                return { success: false, message: "Customer not found." };
            }
            const pending = createPendingAction({
                userId,
                actionType: "delete_customer",
                summary: `Delete customer "${customer.name}"${customer.company_name ? ` (${customer.company_name})` : ""}?`,
                payload: { customer_id: customer.id },
            });
            state.pendingConfirmation = pending;
            return {
                success: true,
                requires_confirmation: true,
                confirmation: pending,
                message: `Please ask the user to confirm: ${pending.summary}`,
            };
        }

        // Products
        case "search_products":
            return await searchProducts({ userId, query: args.query || "" });

        case "create_product": {
            const res = await createProduct({ userId, ...args });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "products" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Product created",
                    message: res.message,
                });
            }
            return res;
        }

        case "update_product": {
            const res = await updateProduct({ userId, ...args });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "products" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Product updated",
                    message: res.message,
                });
            }
            return res;
        }

        case "delete_product": {
            const product = await findProductForDelete({
                userId,
                product_id: args.product_id,
            });
            if (!product) {
                return { success: false, message: "Product not found." };
            }
            const pending = createPendingAction({
                userId,
                actionType: "delete_product",
                summary: `Delete product "${product.name}"?`,
                payload: { product_id: product.id },
            });
            state.pendingConfirmation = pending;
            return {
                success: true,
                requires_confirmation: true,
                confirmation: pending,
                message: `Please ask the user to confirm: ${pending.summary}`,
            };
        }

        // Invoices
        case "search_invoices":
            return await searchInvoices({
                userId,
                query: args.query || "",
                status: args.status || "",
            });

        case "get_invoice_details":
            return await getInvoiceDetails({
                userId,
                invoice_id: args.invoice_id,
                invoice_number: args.invoice_number,
            });

        case "create_invoice": {
            const res = await createInvoice({ userId, ...args });
            if (res.success && res.invoice) {
                state.clientActions.push({ type: "REFRESH", entity: "invoices" });
                state.clientActions.push({ type: "REFRESH", entity: "dashboard" });
                state.clientActions.push({
                    type: "NAVIGATE",
                    path: `/invoices/${res.invoice.id}`,
                });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Invoice created",
                    message: res.message,
                });
            }
            return res;
        }

        case "update_invoice": {
            const res = await updateInvoice({ userId, ...args });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "invoices" });
                state.clientActions.push({ type: "REFRESH", entity: "dashboard" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Invoice updated",
                    message: res.message,
                });
            }
            return res;
        }

        case "update_invoice_status": {
            if (String(args.status || "").toLowerCase() === "cancelled") {
                return await executeTool({ name: "cancel_invoice", args, userId, state });
            }
            const res = await updateInvoiceStatus({ userId, ...args });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "invoices" });
                state.clientActions.push({ type: "REFRESH", entity: "dashboard" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Status updated",
                    message: res.message,
                });
            }
            return res;
        }

        case "cancel_invoice": {
            const invoice = await findInvoiceForCancel({
                userId,
                invoice_id: args.invoice_id,
                invoice_number: args.invoice_number,
            });
            if (!invoice) {
                return { success: false, message: "Invoice not found." };
            }
            if (invoice.status === "paid") {
                return { success: false, message: `Paid invoice ${invoice.invoice_number} cannot be cancelled.` };
            }
            if (invoice.status === "cancelled") {
                return { success: false, message: `Invoice ${invoice.invoice_number} is already cancelled.` };
            }
            const pending = createPendingAction({
                userId,
                actionType: "cancel_invoice",
                summary: `Cancel invoice ${invoice.invoice_number} (₹${Number(invoice.total_amount).toLocaleString("en-IN")})?`,
                payload: { invoice_id: invoice.id },
            });
            state.pendingConfirmation = pending;
            return {
                success: true,
                requires_confirmation: true,
                confirmation: pending,
                message: `Please ask the user to confirm: ${pending.summary}`,
            };
        }

        case "send_invoice_email": {
            const res = await sendInvoiceByEmail({
                userId,
                invoice_id: args.invoice_id,
                invoice_number: args.invoice_number,
            });
            if (res.success) {
                state.clientActions.push({ type: "REFRESH", entity: "invoices" });
                state.clientActions.push({ type: "REFRESH", entity: "dashboard" });
                state.clientActions.push({
                    type: "TOAST",
                    variant: "success",
                    title: "Invoice sent",
                    message: res.message,
                });
            }
            return res;
        }

        case "get_invoice_payment_link": {
            const res = await getInvoicePaymentLink({
                userId,
                invoice_id: args.invoice_id,
                invoice_number: args.invoice_number,
            });
            if (res.success && res.payment_url) {
                state.clientActions.push({
                    type: "COPY_TEXT",
                    text: res.payment_url,
                    label: "Payment link copied",
                });
            }
            return res;
        }

        // Confirmation resolution via voice
        case "confirm_pending_action": {
            const latest = getLatestPendingAction(userId);
            if (!latest) {
                return { success: false, message: "No pending delete or cancel action found." };
            }
            consumePendingAction({ id: latest.id, userId });
            const { result, clientActions } = await executeConfirmedPayload({
                entry: latest,
                userId,
            });
            state.clientActions.push(...clientActions);
            state.pendingConfirmation = null;
            return result;
        }

        case "cancel_pending_action": {
            const latest = getLatestPendingAction(userId);
            if (!latest) {
                return { success: false, message: "No pending action to cancel." };
            }
            clearPendingAction({ id: latest.id, userId });
            state.pendingConfirmation = null;
            return { success: true, message: "Pending action cancelled. Nothing was modified." };
        }

        default:
            throw new Error(`Unknown assistant tool: ${name}`);
    }
};

const isRetryableModelError = (err) => {
    const status = err?.statusCode || err?.status;
    return status === 503 || status === 429 || status === 500 || status === 404;
};

const createInteractionWithFallback = async ({
    ai,
    models,
    input,
    tools,
    system_instruction,
}) => {
    let lastError;

    for (let i = 0; i < models.length; i++) {
        const candidateModel = models[i];
        try {
            const interaction = await ai.interactions.create({
                model: candidateModel,
                input,
                tools,
                system_instruction,
                store: false,
            });
            return { interaction, usedModel: candidateModel };
        } catch (err) {
            lastError = err;
            const hasNext = i < models.length - 1;
            if (!hasNext || !isRetryableModelError(err)) {
                throw err;
            }
            console.warn(
                `Vouchi model "${candidateModel}" failed (${err.statusCode || err.status}), falling back to "${models[i + 1]}"...`
            );
            await new Promise((resolve) => setTimeout(resolve, 250));
        }
    }

    throw lastError;
};

const runAgent = async ({ message, userId, history = [], currentPath = "/" }) => {
    if (!message || typeof message !== "string" || !message.trim()) {
        throw new Error("A valid message is required.");
    }
    if (!userId) {
        throw new Error("Authenticated user is required.");
    }

    const { ai, model, models } = getGeminiClient();
    const modelOrder = Array.isArray(models) && models.length > 0 ? models : [model];
    const existingPending = getLatestPendingAction(userId);

    const state = {
        clientActions: [],
        pendingConfirmation: existingPending
            ? {
                id: existingPending.id,
                actionType: existingPending.actionType,
                summary: existingPending.summary,
            }
            : null,
    };

    const promptText = buildContextPrompt({
        message,
        history,
        pendingAction: existingPending,
        currentPath,
    });

    const turnHistory = [
        {
            type: "user_input",
            content: [{ type: "text", text: promptText }],
        },
    ];

    let activeModelOrder = modelOrder;
    let { interaction, usedModel } = await createInteractionWithFallback({
        ai,
        models: activeModelOrder,
        input: turnHistory,
        tools: assistantTools,
        system_instruction: assistantInstructions,
    });
    activeModelOrder = [usedModel, ...activeModelOrder.filter((m) => m !== usedModel)];

    // Allow up to 5 tool rounds for chained voice requests
    for (let round = 0; round < 5; round++) {
        const functionCalls = (interaction.steps || []).filter(
            (step) => step.type === "function_call"
        );

        if (functionCalls.length === 0) {
            return {
                reply:
                    interaction.output_text ||
                    "Done! Let me know what you need next.",
                clientActions: state.clientActions,
                pendingConfirmation: state.pendingConfirmation,
            };
        }

        turnHistory.push(...interaction.steps);

        for (const call of functionCalls) {
            let args = {};
            try {
                args =
                    typeof call.arguments === "string"
                        ? JSON.parse(call.arguments)
                        : call.arguments || {};
            } catch {
                args = {};
            }

            let toolResult;
            try {
                toolResult = await executeTool({
                    name: call.name,
                    args,
                    userId,
                    state,
                });
            } catch (toolError) {
                console.error(`Tool "${call.name}" error:`, toolError);
                toolResult = {
                    success: false,
                    message: toolError.message || "Tool execution failed.",
                };
            }

            turnHistory.push({
                type: "function_result",
                call_id: call.id,
                name: call.name,
                result: [{ type: "text", text: JSON.stringify(toolResult) }],
            });
        }

        ({ interaction, usedModel } = await createInteractionWithFallback({
            ai,
            models: activeModelOrder,
            input: turnHistory,
            tools: assistantTools,
            system_instruction: assistantInstructions,
        }));
        activeModelOrder = [usedModel, ...activeModelOrder.filter((m) => m !== usedModel)];
    }

    return {
        reply:
            interaction.output_text ||
            "I couldn't finish all steps in that request. Please try again.",
        clientActions: state.clientActions,
        pendingConfirmation: state.pendingConfirmation,
    };
};

module.exports = {
    runAgent,
    confirmPendingActionById,
    cancelPendingActionById,
};