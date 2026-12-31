const Business = require("../models/Business");
const {
    createPartnerReferral,
} = require("../services/paypal.service");

const getPaymentAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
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
                payment_account_status:
                    business.payment_account_status,
            },
        });
    } catch (error) {
        console.error(
            "Get payment account error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch payment account",
        });
    }
};

const connectPaymentAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }

        if (
            business.payment_account_status ===
            "connected"
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "PayPal account is already connected",
            });
        }

        const trackingId = `business_${business.id}`;

        const returnUrl =
            process.env.PAYPAL_RETURN_URL;

        if (!returnUrl) {
            return res.status(500).json({
                success: false,
                message:
                    "PayPal return URL is not configured",
            });
        }

        const result =
            await createPartnerReferral({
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
            message:
                "PayPal onboarding link created",
            data: {
                payment_provider: "paypal",
                payment_account_status:
                    "pending",
                onboarding_url:
                    result.actionUrl,
            },
        });
    } catch (error) {
        console.error(
            "Connect PayPal error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Failed to connect PayPal account",
        });
    }
};

const disconnectPaymentAccount = async (req, res) => {
    try {
        const business = await Business.findOne({
            where: {
                user_id: req.user.id,
            },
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
                payment_account_status:
                    "disconnected",
            },
        });
    } catch (error) {
        console.error(
            "Disconnect payment account error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to disconnect payment account",
        });
    }
};

module.exports = {
    getPaymentAccount,
    connectPaymentAccount,
    disconnectPaymentAccount,
};