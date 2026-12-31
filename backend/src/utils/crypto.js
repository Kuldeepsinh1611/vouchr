const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

/**
 * Derives a consistent 32-byte AES key from PAYMENT_ENCRYPTION_KEY in .env.
 * Accepts either a 64-character hex string or any passphrase.
 */
const getEncryptionKey = () => {
    const raw = process.env.PAYMENT_ENCRYPTION_KEY;

    if (!raw || raw.trim().length < 16) {
        if (process.env.NODE_ENV === "production") {
            throw new Error(
                "PAYMENT_ENCRYPTION_KEY (min 16 chars) is required in production"
            );
        }
        // Fallback only for local development when env var isn't set yet
        const devFallback = process.env.JWT_SECRET || "vouchr-local-dev-encryption-key";
        return crypto.createHash("sha256").update(devFallback).digest();
    }

    if (/^[0-9a-fA-F]{64}$/.test(raw.trim())) {
        return Buffer.from(raw.trim(), "hex");
    }

    return crypto.createHash("sha256").update(raw.trim()).digest();
};

/**
 * Encrypts sensitive plaintext (e.g. Razorpay key_secret, webhook_secret)
 * using AES-256-GCM authenticated encryption.
 * Returns format: "<iv_hex>:<auth_tag_hex>:<ciphertext_hex>"
 */
const encryptSecret = (plainText) => {
    if (plainText === undefined || plainText === null || plainText === "") {
        return null;
    }

    const key = getEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([
        cipher.update(String(plainText), "utf8"),
        cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

/**
 * Decrypts a payload produced by encryptSecret().
 */
const decryptSecret = (payload) => {
    if (!payload) return null;

    const parts = String(payload).split(":");
    if (parts.length !== 3) {
        throw new Error("Invalid encrypted credential format");
    }

    const [ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(tagHex, "hex");
    const encrypted = Buffer.from(dataHex, "hex");

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
    ]);

    return decrypted.toString("utf8");
};

const maskKey = (value) => {
    if (!value) return null;
    const str = String(value);
    if (str.length <= 8) return "••••••••";
    return `${str.slice(0, 9)}•••••${str.slice(-4)}`;
};

const generatePublicToken = () => crypto.randomBytes(24).toString("hex");
const generateWebhookToken = () => crypto.randomBytes(16).toString("hex");

module.exports = {
    encryptSecret,
    decryptSecret,
    maskKey,
    generatePublicToken,
    generateWebhookToken,
};