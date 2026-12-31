const puppeteer = require("puppeteer");

const generateInvoicePdf = async (invoice) => {
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));
    };

    const formatDate = (date) => {
        if (!date) {
            return "-";
        }

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const business = invoice.business;
    const customer = invoice.customer;

    const itemsHtml = invoice.items
        .map(
            (item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>
                        <div class="item-name">
                            ${item.description}
                        </div>
                    </td>
                    <td class="text-right">
                        ${Number(item.quantity).toFixed(2)}
                    </td>
                    <td class="text-right">
                        ${formatCurrency(item.unit_price)}
                    </td>
                    <td class="text-right">
                        ${Number(item.tax_rate).toFixed(2)}%
                    </td>
                    <td class="text-right">
                        ${formatCurrency(item.total_amount)}
                    </td>
                </tr>
            `
        )
        .join("");

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8" />

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 0;
                    padding: 40px;
                    font-family: Arial, Helvetica, sans-serif;
                    color: #111111;
                    background: #ffffff;
                    font-size: 13px;
                }

                .container {
                    max-width: 900px;
                    margin: 0 auto;
                }

                .header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    padding-bottom: 30px;
                    border-bottom: 2px solid #111111;
                }

                .business-name {
                    font-size: 28px;
                    font-weight: 700;
                    margin-bottom: 8px;
                }

                .business-details {
                    color: #6b7280;
                    line-height: 1.6;
                }

                .invoice-title {
                    text-align: right;
                }

                .invoice-title h1 {
                    margin: 0;
                    font-size: 34px;
                    letter-spacing: -1px;
                }

                .invoice-number {
                    margin-top: 8px;
                    color: #6b7280;
                    font-size: 14px;
                }

                .info-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 40px;
                    margin-top: 35px;
                }

                .label {
                    color: #6b7280;
                    font-size: 11px;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 7px;
                }

                .customer-name {
                    font-size: 16px;
                    font-weight: 700;
                    margin-bottom: 5px;
                }

                .customer-details {
                    color: #6b7280;
                    line-height: 1.6;
                }

                .dates {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 25px;
                }

                .date-value {
                    font-weight: 600;
                }

                .status {
                    display: inline-block;
                    margin-top: 10px;
                    padding: 5px 10px;
                    border-radius: 20px;
                    background: #fff4bf;
                    font-size: 11px;
                    font-weight: 700;
                    text-transform: uppercase;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 40px;
                }

                th {
                    padding: 12px 10px;
                    background: #111111;
                    color: #ffffff;
                    font-size: 11px;
                    text-align: left;
                    text-transform: uppercase;
                }

                td {
                    padding: 14px 10px;
                    border-bottom: 1px solid #e7e5e0;
                    vertical-align: top;
                }

                .item-name {
                    font-weight: 500;
                }

                .text-right {
                    text-align: right;
                }

                .summary {
                    width: 320px;
                    margin-left: auto;
                    margin-top: 25px;
                }

                .summary-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 7px 0;
                    color: #6b7280;
                }

                .summary-total {
                    display: flex;
                    justify-content: space-between;
                    margin-top: 10px;
                    padding-top: 15px;
                    border-top: 2px solid #111111;
                    font-size: 18px;
                    font-weight: 700;
                    color: #111111;
                }

                .notes {
                    margin-top: 45px;
                    padding-top: 25px;
                    border-top: 1px solid #e7e5e0;
                }

                .notes-section {
                    margin-bottom: 25px;
                }

                .notes-title {
                    font-weight: 700;
                    margin-bottom: 8px;
                }

                .notes-text {
                    color: #6b7280;
                    line-height: 1.6;
                    white-space: pre-wrap;
                }

                .footer {
                    margin-top: 50px;
                    padding-top: 20px;
                    border-top: 1px solid #e7e5e0;
                    text-align: center;
                    color: #9ca3af;
                    font-size: 11px;
                }

                @media print {
                    body {
                        padding: 0;
                    }

                    .container {
                        max-width: none;
                    }
                }
            </style>
        </head>

        <body>
            <div class="container">

                <div class="header">
                    <div>
                        <div class="business-name">
                            ${business?.business_name || "Vouchr"}
                        </div>

                        <div class="business-details">
                            ${business?.email || ""}
                            ${business?.phone ? `<br />${business.phone}` : ""}
                            ${business?.address
            ? `<br />${business.address}`
            : ""
        }
                            ${business?.city
            ? `<br />${business.city}, ${business.state || ""
            }`
            : ""
        }
                            ${business?.tax_number
            ? `<br />Tax No: ${business.tax_number}`
            : ""
        }
                        </div>
                    </div>

                    <div class="invoice-title">
                        <h1>INVOICE</h1>

                        <div class="invoice-number">
                            ${invoice.invoice_number}
                        </div>
                    </div>
                </div>

                <div class="info-grid">
                    <div>
                        <div class="label">
                            Bill To
                        </div>

                        <div class="customer-name">
                            ${customer?.name || "-"}
                        </div>

                        <div class="customer-details">
                            ${customer?.company_name || ""}
                            ${customer?.email
            ? `<br />${customer.email}`
            : ""
        }
                            ${customer?.phone
            ? `<br />${customer.phone}`
            : ""
        }
                            ${customer?.address
            ? `<br />${customer.address}`
            : ""
        }
                            ${customer?.city
            ? `<br />${customer.city}, ${customer.state || ""
            }`
            : ""
        }
                        </div>
                    </div>

                    <div class="dates">
                        <div>
                            <div class="label">
                                Issue Date
                            </div>

                            <div class="date-value">
                                ${formatDate(invoice.issue_date)}
                            </div>
                        </div>

                        <div>
                            <div class="label">
                                Due Date
                            </div>

                            <div class="date-value">
                                ${formatDate(invoice.due_date)}
                            </div>
                        </div>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Description</th>
                            <th class="text-right">Qty</th>
                            <th class="text-right">Price</th>
                            <th class="text-right">Tax</th>
                            <th class="text-right">Total</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>

                <div class="summary">
                    <div class="summary-row">
                        <span>Subtotal</span>
                        <span>${formatCurrency(invoice.subtotal)}</span>
                    </div>

                    <div class="summary-row">
                        <span>Tax</span>
                        <span>${formatCurrency(invoice.tax_amount)}</span>
                    </div>

                    <div class="summary-total">
                        <span>Total</span>
                        <span>${formatCurrency(invoice.total_amount)}</span>
                    </div>
                </div>

                ${invoice.notes || invoice.terms
            ? `
                            <div class="notes">

                                ${invoice.notes
                ? `
                                            <div class="notes-section">
                                                <div class="notes-title">
                                                    Notes
                                                </div>

                                                <div class="notes-text">
                                                    ${invoice.notes}
                                                </div>
                                            </div>
                                        `
                : ""
            }

                                ${invoice.terms
                ? `
                                            <div class="notes-section">
                                                <div class="notes-title">
                                                    Terms & Conditions
                                                </div>

                                                <div class="notes-text">
                                                    ${invoice.terms}
                                                </div>
                                            </div>
                                        `
                : ""
            }

                            </div>
                        `
            : ""
        }

                ${invoice.payment_url && invoice.status !== "paid" && invoice.status !== "cancelled"
            ? `
                            <div style="margin-top: 26px; padding: 16px 20px; border-radius: 12px; background: #f8f5ff; border: 1px solid #e4dcfb; display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #5538a8;">Pay Online</div>
                                    <div style="font-size: 12px; color: #4b5563; margin-top: 4px;">Pay securely with UPI, Cards, or NetBanking</div>
                                </div>
                                <a href="${invoice.payment_url}" style="display: inline-block; padding: 10px 18px; border-radius: 999px; background: #14151a; color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 600;">
                                    Pay Invoice →
                                </a>
                            </div>
                        `
            : ""
        }

                <div class="footer">
                    Generated by Vouchr
                </div>

            </div>
        </body>
        </html>
    `;

    const browser = await puppeteer.launch({
        headless: true,
    });

    try {
        const page = await browser.newPage();

        await page.setContent(html, {
            waitUntil: "networkidle0",
        });

        const pdfBuffer = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
                top: "20mm",
                right: "15mm",
                bottom: "20mm",
                left: "15mm",
            },
        });

        return pdfBuffer;
    } finally {
        await browser.close();
    }
};

module.exports = {
    generateInvoicePdf,
};