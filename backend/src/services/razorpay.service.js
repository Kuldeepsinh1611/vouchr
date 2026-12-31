const crypto = require("crypto");

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

/**
 * Builds the Authorization header for either BYOG API keys or future OAuth tokens.
 */
const buildAuthHeader = ({ authType = "api_key", keyId, keySecret, accessToken }) => {
    if (authType === "oauth" && accessToken) {
        return `Bearer ${accessToken}`;
    }
    const token = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    return `Basic ${token}`;
};

/**
 * Performs a lightweight authenticated read against Razorpay to verify credentials.
 */
const verifyRazorpayKeys = async ({ keyId, keySecret }) => {
    const response = await fetch(`${RAZORPAY_API_BASE}/orders?count=1`, {
        method: "GET",
        headers: {
            Authorization: buildAuthHeader({ authType: "api_key", keyId, keySecret }),
        },
    });

    if (!response.ok) {
        let message = "Invalid Razorpay Key ID or Key Secret";
        try {
            const data = await response.json();
            message = data?.error?.description || message;
        } catch {
            // Keep generic error message
        }
        throw new Error(message);
    }

    return true;
};

/**
 * Creates a Razorpay Order on behalf of the merchant using their own credentials.
 * Amount must be passed in the smallest currency unit (e.g. paise for INR).
 */
const createRazorpayOrder = async ({
    authType = "api_key",
    keyId,
    keySecret,
    accessToken,
    amountInSubunits,
    currency = "INR",
    receipt,
    notes = {},
}) => {
    const response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
        method: "POST",
        headers: {
            Authorization: buildAuthHeader({ authType, keyId, keySecret, accessToken }),
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            amount: Math.round(Number(amountInSubunits)),
            currency,
            receipt: String(receipt).slice(0, 40),
            notes,
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        console.error("Razorpay createOrder error:", data);
        throw new Error(data?.error?.description || "Failed to create Razorpay order");
    }

    return data;
};

/**
 * Fetches payment details (method, status, amount) directly from Razorpay.
 */
const fetchRazorpayPayment = async ({
    authType = "api_key",
    keyId,
    keySecret,
    accessToken,
    paymentId,
}) => {
    const response = await fetch(`${RAZORPAY_API_BASE}/payments/${paymentId}`, {
        method: "GET",
        headers: {
            Authorization: buildAuthHeader({ authType, keyId, keySecret, accessToken }),
        },
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data?.error?.description || "Failed to fetch payment details");
    }

    return data;
};

/**
 * Timing-safe HMAC-SHA256 verification for Razorpay Checkout callback.
 */
const verifyCheckoutSignature = ({ orderId, paymentId, signature, keySecret }) => {
    if (!orderId || !paymentId || !signature || !keySecret) return false;

    const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    const sigBuf = Buffer.from(String(signature), "utf8");
    const expBuf = Buffer.from(expected, "utf8");

    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
};

/**
 * Timing-safe HMAC-SHA256 verification for Razorpay webhooks using raw request body.
 */
const verifyWebhookSignature = ({ rawBody, signature, webhookSecret }) => {
    if (!rawBody || !signature || !webhookSecret) return false;

    const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

    const sigBuf = Buffer.from(String(signature), "utf8");
    const expBuf = Buffer.from(expected, "utf8");

    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
};

module.exports = {
    verifyRazorpayKeys,
    createRazorpayOrder,
    fetchRazorpayPayment,
    verifyCheckoutSignature,
    verifyWebhookSignature,
};