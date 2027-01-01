const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
    },
});

const sendEmail = async ({
    to,
    subject,
    html,
    text,
    attachments = [],
}) => {
    const mailOptions = {
        from: process.env.SMTP_FROM,
        to,
        subject,
        html,
        ...(text ? { text } : {}),
        attachments,
    };

    return transporter.sendMail(mailOptions);
};

module.exports = {
    sendEmail,
};