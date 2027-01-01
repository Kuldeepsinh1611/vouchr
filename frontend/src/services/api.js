import { getAccessToken } from "../utils/auth";

const API_URL = import.meta.env.VITE_API_URL;

export const apiRequest = async (endpoint, options = {}) => {
    const token = getAccessToken();

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",

            ...(token && {
                Authorization: `Bearer ${token}`,
            }),

            ...options.headers,
        },
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
};

export const healthCheck = () => {
    return apiRequest("/health");
};

export const registerUser = (userData) => {
    return apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData),
    });
};

export const loginUser = (credentials) => {
    return apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
    });
};

export const getCurrentUser = () => {
    return apiRequest("/auth/me");
};

export const createBusiness = (businessData) => {
    return apiRequest("/business", {
        method: "POST",
        body: JSON.stringify(businessData),
    });
};

export const getMyBusiness = () => {
    return apiRequest("/business/me");
};

export const createCustomer = (customerData) => {
    return apiRequest("/customers", {
        method: "POST",
        body: JSON.stringify(customerData),
    });
};

export const getCustomers = () => {
    return apiRequest("/customers");
};

export const updateCustomer = (id, customerData) => {
    return apiRequest(`/customers/${id}`, {
        method: "PUT",
        body: JSON.stringify(customerData),
    });
};

export const deleteCustomer = (id) => {
    return apiRequest(`/customers/${id}`, {
        method: "DELETE",
    });
};

export const createProduct = (productData) => {
    return apiRequest("/products", {
        method: "POST",
        body: JSON.stringify(productData),
    });
};

export const getProducts = () => {
    return apiRequest("/products");
};

export const updateProduct = (id, productData) => {
    return apiRequest(`/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(productData),
    });
};

export const deleteProduct = (id) => {
    return apiRequest(`/products/${id}`, {
        method: "DELETE",
    });
};

export const createInvoice = (invoiceData) => {
    return apiRequest("/invoices", {
        method: "POST",
        body: JSON.stringify(invoiceData),
    });
};

export const updateInvoice = (id, invoiceData) => {
    return apiRequest(`/invoices/${id}`, {
        method: "PUT",
        body: JSON.stringify(invoiceData),
    });
};

export const getInvoices = () => {
    return apiRequest("/invoices");
};

export const getInvoiceById = (id) => {
    return apiRequest(`/invoices/${id}`);
};

export const updateInvoiceStatus = (id, status) => {
    return apiRequest(`/invoices/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
};

export const downloadInvoicePdf = async (id) => {
    const token = getAccessToken();

    const response = await fetch(
        `${API_URL}/invoices/${id}/pdf`,
        {
            headers: {
                ...(token && {
                    Authorization: `Bearer ${token}`,
                }),
            },
        }
    );

    if (!response.ok) {
        let message = "Failed to download invoice PDF";

        try {
            const data = await response.json();
            message = data.message || message;
        } catch {
            // Response was not JSON.
        }

        throw new Error(message);
    }

    return response.blob();
};

export const sendInvoice = (id) => {
    return apiRequest(`/invoices/${id}/send`, {
        method: "POST",
    });
};

export const getPaymentAccount = () => {
    return apiRequest("/business/payment-account");
};

export const connectPayPal = () => {
    return apiRequest(
        "/business/payment-account/connect",
        {
            method: "POST",
        }
    );
};

export const disconnectPayPal = () => {
    return apiRequest(
        "/business/payment-account/disconnect",
        {
            method: "POST",
        }
    );
};

export const getDashboardData = () => {
    return apiRequest("/dashboard");
};

// Razorpay BYOG Account Endpoints
export const getRazorpayAccount = () => {
    return apiRequest("/business/payment-account/razorpay");
};

export const saveRazorpayAccount = (payload) => {
    return apiRequest("/business/payment-account/razorpay", {
        method: "POST",
        body: JSON.stringify(payload),
    });
};

export const disconnectRazorpayAccount = () => {
    return apiRequest("/business/payment-account/razorpay", {
        method: "DELETE",
    });
};

// Public Unauthenticated Invoice Checkout Endpoints
const publicRequest = async (endpoint, options = {}) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }
    return data;
};

export const getPublicInvoice = (token) => {
    return publicRequest(`/public/invoices/${token}`);
};

export const createPublicRazorpayOrder = (token) => {
    return publicRequest(`/public/invoices/${token}/razorpay/order`, {
        method: "POST",
    });
};

export const verifyPublicRazorpayPayment = (token, payload) => {
    return publicRequest(`/public/invoices/${token}/razorpay/verify`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
};

export const sendAssistantMessage = ({ message, history = [], currentPath = "/" }) => {
    return apiRequest("/assistant/chat", {
        method: "POST",
        body: JSON.stringify({ message, history, currentPath }),
    });
};

export const confirmAssistantAction = (actionId) => {
    return apiRequest("/assistant/confirm", {
        method: "POST",
        body: JSON.stringify({ actionId }),
    });
};

export const cancelAssistantAction = (actionId) => {
    return apiRequest("/assistant/cancel", {
        method: "POST",
        body: JSON.stringify({ actionId }),
    });
};