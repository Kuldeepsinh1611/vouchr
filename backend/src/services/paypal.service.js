const PAYPAL_BASE_URL =
    process.env.PAYPAL_ENVIRONMENT === "live"
        ? "https://api-m.paypal.com"
        : "https://api-m.sandbox.paypal.com";

const getPayPalAccessToken = async () => {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error(
            "PayPal credentials are not configured"
        );
    }

    const credentials = Buffer.from(
        `${clientId}:${clientSecret}`
    ).toString("base64");

    const response = await fetch(
        `${PAYPAL_BASE_URL}/v1/oauth2/token`,
        {
            method: "POST",
            headers: {
                Authorization: `Basic ${credentials}`,
                "Content-Type":
                    "application/x-www-form-urlencoded",
            },
            body: "grant_type=client_credentials",
        }
    );

    const data = await response.json();

    if (!response.ok) {
        console.error(
            "PayPal access token error:",
            data
        );

        throw new Error(
            data.error_description ||
            "Failed to authenticate with PayPal"
        );
    }

    return data.access_token;
};

const createPartnerReferral = async ({
    trackingId,
    returnUrl,
    email,
}) => {
    const accessToken =
        await getPayPalAccessToken();

    const response = await fetch(
        `${PAYPAL_BASE_URL}/v2/customer/partner-referrals`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                tracking_id: trackingId,

                partner_config_override: {
                    return_url: returnUrl,
                    return_url_description:
                        "Return to Vouchr after completing PayPal setup",
                },

                operations: [
                    {
                        operation: "API_INTEGRATION",
                        api_integration_preference: {
                            rest_api_integration: {
                                integration_method:
                                    "PAYPAL",
                                integration_type:
                                    "THIRD_PARTY",
                                third_party_details: {
                                    features: [
                                        "PAYMENT",
                                        "REFUND",
                                    ],
                                },
                            },
                        },
                    },
                ],

                products: [
                    "EXPRESS_CHECKOUT",
                ],

                email,
            }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        console.error(
            "PayPal partner referral error:",
            data
        );

        throw new Error(
            data.message ||
            "Failed to create PayPal onboarding link"
        );
    }

    const actionLink = data.links?.find(
        (link) => link.rel === "action_url"
    );

    if (!actionLink?.href) {
        throw new Error(
            "PayPal onboarding URL was not returned"
        );
    }

    return {
        actionUrl: actionLink.href,
        referralId:
            data.partner_referral_id || null,
    };
};

module.exports = {
    getPayPalAccessToken,
    createPartnerReferral,
};