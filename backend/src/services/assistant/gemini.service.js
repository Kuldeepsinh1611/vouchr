const { GoogleGenAI } = require("@google/genai");

let cachedClient = null;

/**
 * Lazily initializes the Gemini client so the backend still boots cleanly
 * even before GEMINI_API_KEY is added to .env.
 */
const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
        const err = new Error("GEMINI_API_KEY is missing from backend .env");
        err.statusCode = 503;
        err.code = "GEMINI_API_KEY_MISSING";
        throw err;
    }

    if (!cachedClient) {
        cachedClient = new GoogleGenAI({ apiKey: apiKey.trim() });
    }

    const primaryModel = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
    const envFallbacks = (process.env.GEMINI_FALLBACK_MODELS || "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);

    const defaults =
        envFallbacks.length > 0
            ? envFallbacks
            : ["gemini-3.5-flash-lite", "gemini-3.8-flash"];

    const models = [...new Set([primaryModel, ...defaults])];

    return {
        ai: cachedClient,
        model: primaryModel,
        models,
    };
};

module.exports = {
    getGeminiClient,
};