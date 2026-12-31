const { Business, PaymentAccount } = require("../models");
const { createPartnerReferral } = require("../services/paypal.service");
const { verifyRazorpayKeys } = require("../services/razorpay.service");
const {
    encryptSecret,
    generateWebhookToken,
    maskKey,
} = require("../utils/crypto");

const buildWebhookUrl = (req, webhookToken) => {
    const base =
        process.env.BACKEND_PUBLIC_URL ||
        `${req.protocol}://${req.get("host")}`;
    return `${base.replace(/\/+$/, "")}/api/webhooks/razorpay/${webhookToken}`;
};

const serializeRazorpayAccount = (req, account) => {
    if (!account) {
        return {
            provider: "razorpay",
            auth_type: "api_key",
            mode: "test",
            status: "disconnected",
            key_id_masked: null,
            has_webhook_secret: false,
            webhook_url: null,
            last_verified_at: null,
        };
    }

    return {
        id: account.id,
        provider: account.provider,
        auth_type: account.auth_type,
        mode: account.mode,
        status: account.status,
        key_id_masked: maskKey(account.key_id),
        has_webhook_secret: Boolean(account.encrypted_webhook_secret),
        webhook_url: account.webhook_token
            ? buildWebhookUrl(req, account.webhook_token)
            : null,
        last_verified_at: account.last_verified_at,
    };
};

// ---------------- Existing PayPal Endpoints ----------------
const getPaymentAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: { user_id: req.user.id },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Payment account fetched successfully",
            data: {
                payment_provider: business.payment_provider,
                payment_account_id: business.payment_account_id,
                payment_account_status: business.payment_account_status,
            },
        });
    } catch (error) {
        console.error("Get payment account error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch payment account",
        });
    }
};

const connectPaymentAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: { user_id: req.user.id },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        if (business.payment_account_status === "connected") {
            return res.status(400).json({
                success: false,
                message: "PayPal account is already connected",
            });
        }

        const trackingId = `business_${business.id}`;
        const returnUrl = process.env.PAYPAL_RETURN_URL;

        if (!returnUrl) {
            return res.status(500).json({
                success: false,
                message: "PayPal return URL is not configured",
            });
        }

        const result = await createPartnerReferral({
            trackingId,
            returnUrl,
            email: business.email,
        });

        await business.update({
            payment_provider: "paypal",
            payment_account_status: "pending",
        });

        return res.status(200).json({
            success: true,
            message: "PayPal onboarding link created",
            data: {
                payment_provider: "paypal",
                payment_account_status: "pending",
                onboarding_url: result.actionUrl,
            },
        });
    } catch (error) {
        console.error("Connect PayPal error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to connect PayPal account",
        });
    }
};

const disconnectPaymentAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: { user_id: req.user.id },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        await business.update({
            payment_provider: null,
            payment_account_id: null,
            payment_account_status: "disconnected",
        });

        return res.status(200).json({
            success: true,
            message: "Payment account disconnected",
            data: {
                payment_provider: null,
                payment_account_id: null,
                payment_account_status: "disconnected",
            },
        });
    } catch (error) {
        console.error("Disconnect payment account error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to disconnect payment account",
        });
    }
};

// ---------------- Razorpay BYOG Endpoints ----------------
const getRazorpayAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: { user_id: req.user.id },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const account = await PaymentAccount.findOne({
            where: {
                business_id: business.id,
                provider: "razorpay",
            },
        });

        return res.status(200).json({
            success: true,
            message: "Razorpay account fetched successfully",
            data: serializeRazorpayAccount(req, account),
        });
    } catch (error) {
        console.error("Get Razorpay account error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Razorpay account",
        });
    }
};

const saveRazorpayAccount = async (req, res) => {
    try {
        const { key_id, key_secret, webhook_secret } = req.body;

        const keyId = String(key_id || "").trim();
        const keySecret = String(key_secret || "").trim();
        const webhookSecret = String(webhook_secret || "").trim();

        if (!keyId || !keySecret) {
            return res.status(400).json({
                success: false,
                message: "Razorpay Key ID and Key Secret are required",
            });
        }

        if (!keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) {
            return res.status(400).json({
                success: false,
                message: "Key ID must start with rzp_test_ or rzp_live_",
            });
        }

        const mode = keyId.startsWith("rzp_live_") ? "live" : "test";

        const business = await Business.findOne({
            where: { user_id: req.user.id },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        // Verify keys against Razorpay before saving them as connected
        await verifyRazorpayKeys({ keyId, keySecret });

        const encryptedCredentials = encryptSecret(
            JSON.stringify({ key_secret: keySecret })
        );

        let account = await PaymentAccount.findOne({
            where: {
                business_id: business.id,
                provider: "razorpay",
            },
        });

        const encryptedWebhookSecret = webhookSecret
            ? encryptSecret(webhookSecret)
            : account?.encrypted_webhook_secret || null;

        if (account) {
            await account.update({
                auth_type: "api_key",
                mode,
                key_id: keyId,
                encrypted_credentials: encryptedCredentials,
                encrypted_webhook_secret: encryptedWebhookSecret,
                webhook_token: account.webhook_token || generateWebhookToken(),
                status: "connected",
                is_default: true,
                last_verified_at: new Date(),
            });
        } else {
            account = await PaymentAccount.create({
                business_id: business.id,
                provider: "razorpay",
                auth_type: "api_key",
                mode,
                key_id: keyId,
                encrypted_credentials: encryptedCredentials,
                encrypted_webhook_secret: encryptedWebhookSecret,
                webhook_token: generateWebhookToken(),
                status: "connected",
                is_default: true,
                last_verified_at: new Date(),
            });
        }

        return res.status(200).json({
            success: true,
            message: `Razorpay (${mode} mode) connected successfully`,
            data: serializeRazorpayAccount(req, account),
        });
    } catch (error) {
        console.error("Save Razorpay account error:", error);
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to verify and save Razorpay keys",
        });
    }
};

const disconnectRazorpayAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: { user_id: req.user.id },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        const account = await PaymentAccount.findOne({
            where: {
                business_id: business.id,
                provider: "razorpay",
            },
        });

        if (account) {
            await account.update({
                key_id: null,
                encrypted_credentials: null,
                encrypted_webhook_secret: null,
                status: "disconnected",
                last_verified_at: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Razorpay account disconnected",
            data: serializeRazorpayAccount(req, null),
        });
    } catch (error) {
        console.error("Disconnect Razorpay account error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to disconnect Razorpay account",
        });
    }
};

module.exports = {
    getPaymentAccount,
    connectPaymentAccount,
    disconnectPaymentAccount,
    getRazorpayAccount,
    saveRazorpayAccount,
    disconnectRazorpayAccount,
};