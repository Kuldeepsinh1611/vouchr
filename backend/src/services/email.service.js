const nodemailer = require("nodemailer");

let cachedTransporter = null;

const getSmtpTransporter = () => {
    if (!cachedTransporter) {
        cachedTransporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === "true",
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD,
            },
        });
    }
    return cachedTransporter;
};

const parseSender = (rawFrom) => {
    const value = String(rawFrom || "").trim();
    const match = value.match(/^"?([^"<]+?)"?\s*<([^>]+)>$/);
    if (match) {
        return { name: match[1].trim(), email: match[2].trim() };
    }
    return { name: process.env.BREVO_SENDER_NAME || "Vouchr", email: value };
};

const sendViaBrevo = async ({ to, subject, html, text, attachments = [] }) => {
    const apiKey = process.env.BREVO_API_KEY.trim();
    const sender = parseSender(process.env.BREVO_SENDER_EMAIL || process.env.SMTP_FROM);

    if (!sender.email) {
        throw new Error("BREVO_SENDER_EMAIL (or SMTP_FROM) is required when using Brevo.");
    }

    const payload = {
        sender,
        to: [{ email: to }],
        subject,
        htmlContent: html,
        ...(text ? { textContent: text } : {}),
    };

    if (attachments.length > 0) {
        payload.attachment = attachments.map((att) => ({
            name: att.filename,
            content: Buffer.isBuffer(att.content)
                ? att.content.toString("base64")
                : Buffer.from(att.content).toString("base64"),
        }));
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "api-key": apiKey,
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Brevo API error (${response.status}): ${errorBody}`);
    }

    return response.json();
};

const sendEmail = async ({
    to,
    subject,
    html,
    text,
    attachments = [],
}) => {
    // Use Brevo HTTPS API (port 443) when configured — works on Render Free where SMTP ports are blocked
    if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim()) {
        return sendViaBrevo({ to, subject, html, text, attachments });
    }

    const mailOptions = {
        from: process.env.SMTP_FROM,
        to,
        subject,
        html,
        ...(text ? { text } : {}),
        attachments,
    };

    return getSmtpTransporter().sendMail(mailOptions);
};

module.exports = {
    sendEmail,
};