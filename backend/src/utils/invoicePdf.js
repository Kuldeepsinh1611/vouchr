const puppeteer = require("puppeteer");

const escapeHtml = (value) => {
    if (value === null || value === undefined) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

const formatMultiline = (value) => escapeHtml(value).replace(/\r?\n/g, "<br />");

const formatAddressParts = (entity) => {
    if (!entity) return [];
    const lines = [];
    if (entity.address) {
        lines.push(formatMultiline(entity.address));
    }
    const cityLine = [entity.city, entity.state].filter(Boolean).map(escapeHtml).join(", ");
    const regionLine = [cityLine, escapeHtml(entity.country || "")].filter(Boolean).join(" · ");
    if (regionLine) {
        lines.push(regionLine);
    }
    return lines;
};

const getInitials = (name) => {
    const cleaned = String(name || "V").trim();
    if (!cleaned) return "V";
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
};

const numberToWordsIndian = (amount) => {
    const num = Number(amount || 0);
    if (!Number.isFinite(num) || num < 0) return "";
    const whole = Math.floor(num);
    const paise = Math.round((num - whole) * 100);

    const ones = [
        "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
        "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
        "Seventeen", "Eighteen", "Nineteen",
    ];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    const twoDigits = (n) => {
        if (n < 20) return ones[n];
        const t = Math.floor(n / 10);
        const o = n % 10;
        return tens[t] + (o ? " " + ones[o] : "");
    };

    const threeDigits = (n) => {
        const h = Math.floor(n / 100);
        const r = n % 100;
        let out = "";
        if (h) out += ones[h] + " Hundred";
        if (r) out += (out ? " " : "") + twoDigits(r);
        return out;
    };

    const convertWhole = (n) => {
        if (n === 0) return "Zero";
        const parts = [];
        const crore = Math.floor(n / 10000000);
        n %= 10000000;
        const lakh = Math.floor(n / 100000);
        n %= 100000;
        const thousand = Math.floor(n / 1000);
        const rest = n % 1000;

        if (crore) parts.push(`${convertWhole(crore)} Crore`);
        if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
        if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
        if (rest) parts.push(threeDigits(rest));
        return parts.join(" ");
    };

    let words = `${convertWhole(whole)} Rupees`;
    if (paise > 0) {
        words += ` and ${twoDigits(paise)} Paise`;
    }
    return `${words} Only`;
};

const getStatusStyle = (status) => {
    const key = String(status || "draft").toLowerCase();
    const map = {
        paid: {
            label: "Paid",
            bg: "#e8f8f1",
            color: "#0f7d52",
            dot: "#10b981",
            border: "#bbf0d8",
        },
        sent: {
            label: "Sent",
            bg: "#eaf3fd",
            color: "#1d4ed8",
            dot: "#3b82f6",
            border: "#c8e0fb",
        },
        pending: {
            label: "Pending",
            bg: "#fff4e0",
            color: "#b45309",
            dot: "#f59e0b",
            border: "#fde2ad",
        },
        overdue: {
            label: "Overdue",
            bg: "#fdecef",
            color: "#c81e45",
            dot: "#e11d48",
            border: "#facad4",
        },
        cancelled: {
            label: "Cancelled",
            bg: "#f3f4f6",
            color: "#4b5563",
            dot: "#9ca3af",
            border: "#e5e7eb",
        },
        draft: {
            label: "Draft",
            bg: "#f0ebfd",
            color: "#5538a8",
            dot: "#7c3aed",
            border: "#dfd4fa",
        },
    };
    return map[key] || map.draft;
};

const buildInvoiceHtml = (invoice) => {
    const business = invoice.business || {};
    const customer = invoice.customer || {};
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const currency = String(business.currency || "INR").toUpperCase();
    const locale = currency === "INR" ? "en-IN" : "en-US";
    const statusKey = String(invoice.status || "draft").toLowerCase();
    const statusMeta = getStatusStyle(statusKey);

    const formatCurrency = (amount) => {
        try {
            return new Intl.NumberFormat(locale, {
                style: "currency",
                currency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(Number(amount || 0));
        } catch {
            return `${currency} ${Number(amount || 0).toFixed(2)}`;
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";
        const parsed = new Date(date);
        if (Number.isNaN(parsed.getTime())) return "—";
        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const subtotal = Number(invoice.subtotal || 0);
    const taxAmount = Number(invoice.tax_amount || 0);
    const discountAmount = Number(invoice.discount_amount || 0);
    const totalAmount = Number(invoice.total_amount || 0);
    const isPaid = statusKey === "paid";
    const isCancelled = statusKey === "cancelled";
    const hasTax = Boolean(business.tax_number) || taxAmount > 0;
    const businessName = business.business_name || "Vouchr";
    const businessInitials = getInitials(businessName);

    const businessAddressLines = formatAddressParts(business);
    const customerAddressLines = formatAddressParts(customer);

    const amountCaption = isPaid
        ? "Paid in full — thank you!"
        : isCancelled
            ? "This invoice has been cancelled"
            : invoice.due_date
                ? `Due by ${formatDate(invoice.due_date)}`
                : "Payable upon receipt";

    const amountTitle = isPaid ? "Amount Paid" : isCancelled ? "Invoice Total" : "Amount Due";
    const amountInWords = currency === "INR" ? numberToWordsIndian(totalAmount) : "";

    const itemsHtml = items.length > 0
        ? items
            .map((item, index) => {
                const qty = Number(item.quantity || 0);
                const qtyDisplay = Number.isInteger(qty) ? String(qty) : qty.toFixed(2);
                const taxRate = Number(item.tax_rate || 0);
                const lineTax = Number(item.tax_amount || 0);
                return `
                    <tr>
                        <td class="col-num">${String(index + 1).padStart(2, "0")}</td>
                        <td class="col-desc">
                            <div class="item-name">${escapeHtml(item.description || "Item")}</div>
                        </td>
                        <td class="col-right tabular">${qtyDisplay}</td>
                        <td class="col-right tabular">${formatCurrency(item.unit_price)}</td>
                        <td class="col-right tabular">
                            <div class="tax-rate">${taxRate > 0 ? `${taxRate.toFixed(taxRate % 1 === 0 ? 0 : 2)}%` : "0%"}</div>
                            ${lineTax > 0 ? `<div class="tax-sub">${formatCurrency(lineTax)}</div>` : ""}
                        </td>
                        <td class="col-right tabular item-total">${formatCurrency(item.total_amount)}</td>
                    </tr>
                `;
            })
            .join("")
        : `
            <tr>
                <td colspan="6" style="text-align: center; padding: 26px 12px; color: #9da2b0;">
                    No line items added to this invoice.
                </td>
            </tr>
        `;

    const showPaymentCard = Boolean(invoice.payment_url) && !isPaid && !isCancelled;

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Invoice ${escapeHtml(invoice.invoice_number)}</title>
<style>
    @page {
        size: A4;
        margin: 12mm 0 12mm 0;
    }

    @page :first {
        margin-top: 0;
    }

    * {
        box-sizing: border-box;
    }

    html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #14151a;
        font-family: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        font-size: 11.5px;
        line-height: 1.5;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }

    .tabular {
        font-variant-numeric: tabular-nums;
    }

    .top-accent {
        height: 7px;
        width: 100%;
        background: linear-gradient(90deg, #f8c6a5 0%, #c9b8fb 35%, #a9cbff 68%, #f4b8dc 100%);
    }

    .page {
        position: relative;
        padding: 30px 36px 20px;
        min-height: 276mm;
        display: flex;
        flex-direction: column;
    }

    .watermark {
        position: fixed;
        top: 46%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-24deg);
        font-size: 76px;
        font-weight: 800;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: ${isPaid ? "rgba(15, 125, 82, 0.055)" : "rgba(75, 85, 99, 0.06)"};
        border: 5px solid ${isPaid ? "rgba(15, 125, 82, 0.07)" : "rgba(75, 85, 99, 0.07)"};
        border-radius: 18px;
        padding: 6px 28px;
        pointer-events: none;
        z-index: 0;
    }

    .content {
        position: relative;
        z-index: 1;
        flex: 1;
        display: flex;
        flex-direction: column;
    }

    /* Header Card */
    .hero-card {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 24px;
        padding: 22px 24px;
        border-radius: 16px;
        background: linear-gradient(135deg, #fdf6f0 0%, #f5f1fd 52%, #eff6fe 100%);
        border: 1px solid rgba(20, 21, 26, 0.07);
    }

    .brand-row {
        display: flex;
        align-items: flex-start;
        gap: 14px;
    }

    .brand-badge {
        width: 44px;
        height: 44px;
        border-radius: 13px;
        background: #14151a;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: 800;
        letter-spacing: -0.02em;
        flex-shrink: 0;
        box-shadow: 0 6px 16px rgba(20, 21, 26, 0.14);
    }

    .business-name {
        font-size: 20px;
        font-weight: 800;
        letter-spacing: -0.025em;
        color: #14151a;
        line-height: 1.2;
        margin-bottom: 5px;
    }

    .business-details {
        color: #5b606e;
        font-size: 10.5px;
        line-height: 1.55;
    }

    .meta-pill {
        display: inline-block;
        margin-top: 6px;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.85);
        border: 1px solid rgba(20, 21, 26, 0.09);
        color: #23252d;
        font-size: 9.5px;
        font-weight: 600;
        letter-spacing: 0.02em;
    }

    .invoice-header-right {
        text-align: right;
        flex-shrink: 0;
    }

    .invoice-eyebrow {
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: #6e7280;
    }

    .invoice-number {
        margin-top: 4px;
        font-size: 24px;
        font-weight: 800;
        letter-spacing: -0.03em;
        color: #14151a;
        line-height: 1.15;
    }

    .status-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 10px;
        padding: 4px 11px;
        border-radius: 999px;
        background: ${statusMeta.bg};
        color: ${statusMeta.color};
        border: 1px solid ${statusMeta.border};
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
    }

    .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: ${statusMeta.dot};
    }

    /* Info Strip */
    .info-strip {
        display: grid;
        grid-template-columns: 1.35fr 1fr 1.05fr;
        gap: 14px;
        margin-top: 18px;
    }

    .info-card {
        border: 1px solid rgba(20, 21, 26, 0.08);
        border-radius: 14px;
        padding: 15px 16px;
        background: #ffffff;
    }

    .amount-card {
        border-radius: 14px;
        padding: 15px 16px;
        background: ${isPaid ? "linear-gradient(135deg, #eafaf3 0%, #f3fcf8 100%)" : isCancelled ? "#f6f7f9" : "#14151a"};
        color: ${isPaid ? "#0f5132" : isCancelled ? "#374151" : "#ffffff"};
        border: 1px solid ${isPaid ? "#bbf0d8" : isCancelled ? "#e5e7eb" : "#14151a"};
        display: flex;
        flex-direction: column;
        justify-content: space-between;
    }

    .section-label {
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #8b90a0;
        margin-bottom: 8px;
    }

    .amount-card .section-label {
        color: ${isPaid ? "#0f7d52" : isCancelled ? "#6b7280" : "rgba(255, 255, 255, 0.62)"};
        margin-bottom: 6px;
    }

    .customer-name {
        font-size: 13.5px;
        font-weight: 700;
        color: #14151a;
        margin-bottom: 2px;
    }

    .customer-company {
        font-size: 10.5px;
        font-weight: 600;
        color: #5538a8;
        margin-bottom: 4px;
    }

    .customer-details {
        color: #5b606e;
        font-size: 10.5px;
        line-height: 1.5;
    }

    .meta-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 9px;
    }

    .meta-pair {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 8px;
        padding-bottom: 7px;
        border-bottom: 1px dashed rgba(20, 21, 26, 0.08);
    }

    .meta-pair:last-child {
        padding-bottom: 0;
        border-bottom: none;
    }

    .meta-key {
        font-size: 10px;
        color: #6e7280;
    }

    .meta-val {
        font-size: 10.5px;
        font-weight: 700;
        color: #14151a;
        text-align: right;
    }

    .amount-value {
        font-size: 22px;
        font-weight: 800;
        letter-spacing: -0.03em;
        line-height: 1.15;
    }

    .amount-caption {
        margin-top: 8px;
        font-size: 10px;
        color: ${isPaid ? "#0f7d52" : isCancelled ? "#6b7280" : "rgba(255, 255, 255, 0.72)"};
    }

    /* Items Table */
    .table-wrap {
        margin-top: 22px;
        border: 1px solid rgba(20, 21, 26, 0.08);
        border-radius: 14px;
        overflow: hidden;
    }

    table {
        width: 100%;
        border-collapse: collapse;
    }

    thead {
        display: table-header-group;
    }

    th {
        padding: 11px 12px;
        background: #f5f2fb;
        color: #4b4f5c;
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        text-align: left;
        border-bottom: 1px solid rgba(20, 21, 26, 0.08);
    }

    th.col-right, td.col-right {
        text-align: right;
    }

    th.col-num, td.col-num {
        width: 40px;
        text-align: center;
        color: #9da2b0;
        font-weight: 600;
        font-size: 10px;
    }

    td {
        padding: 12px 12px;
        border-bottom: 1px solid rgba(20, 21, 26, 0.06);
        vertical-align: top;
        color: #23252d;
        font-size: 11px;
    }

    tbody tr {
        break-inside: avoid;
    }

    tbody tr:nth-child(even) td {
        background: rgba(250, 248, 252, 0.55);
    }

    tbody tr:last-child td {
        border-bottom: none;
    }

    .item-name {
        font-weight: 600;
        color: #14151a;
        line-height: 1.4;
    }

    .tax-rate {
        font-weight: 600;
        color: #23252d;
    }

    .tax-sub {
        font-size: 9.5px;
        color: #8b90a0;
        margin-top: 1px;
    }

    .item-total {
        font-weight: 700;
        color: #14151a;
    }

    /* Bottom Grid: Words/Notes + Totals */
    .bottom-grid {
        display: grid;
        grid-template-columns: 1.25fr 0.95fr;
        gap: 20px;
        margin-top: 20px;
        align-items: start;
        break-inside: avoid;
    }

    .words-box {
        padding: 12px 14px;
        border-radius: 12px;
        background: #faf9fc;
        border: 1px solid rgba(20, 21, 26, 0.07);
        margin-bottom: 12px;
    }

    .words-text {
        font-size: 10.5px;
        font-weight: 600;
        color: #23252d;
        line-height: 1.45;
    }

    .note-block {
        margin-bottom: 11px;
    }

    .note-block:last-child {
        margin-bottom: 0;
    }

    .note-text {
        font-size: 10.5px;
        color: #5b606e;
        line-height: 1.55;
        white-space: pre-wrap;
    }

    .totals-card {
        border-radius: 14px;
        border: 1px solid rgba(20, 21, 26, 0.08);
        background: #faf9fc;
        padding: 14px 16px;
    }

    .total-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 5.5px 0;
        font-size: 11px;
        color: #5b606e;
    }

    .total-row strong {
        color: #14151a;
        font-weight: 600;
    }

    .total-row.discount strong {
        color: #0f7d52;
    }

    .grand-total {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 10px;
        padding-top: 12px;
        border-top: 1.5px solid #14151a;
        font-size: 15px;
        font-weight: 800;
        color: #14151a;
        letter-spacing: -0.02em;
    }

    .grand-sub {
        font-size: 9px;
        font-weight: 600;
        color: #8b90a0;
        margin-top: 4px;
        text-align: right;
    }

    /* Payment Banner */
    .pay-card {
        margin-top: 22px;
        padding: 16px 20px;
        border-radius: 14px;
        background: linear-gradient(135deg, #fdf3ea 0%, #f1ecfd 55%, #eaf3fd 100%);
        border: 1px solid rgba(85, 56, 168, 0.16);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        break-inside: avoid;
    }

    .pay-eyebrow {
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.14em;
        color: #5538a8;
    }

    .pay-title {
        font-size: 12.5px;
        font-weight: 700;
        color: #14151a;
        margin-top: 2px;
    }

    .pay-desc {
        font-size: 10px;
        color: #5b606e;
        margin-top: 2px;
    }

    .pay-url {
        font-size: 8.5px;
        color: #6e7280;
        margin-top: 4px;
        word-break: break-all;
    }

    .pay-btn {
        display: inline-block;
        padding: 10px 18px;
        border-radius: 999px;
        background: #14151a;
        color: #ffffff;
        text-decoration: none;
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
    }

    /* Footer */
    .footer-spacer {
        flex: 1;
        min-height: 24px;
    }

    .footer {
        padding-top: 16px;
        border-top: 1px solid rgba(20, 21, 26, 0.08);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        font-size: 9.5px;
        color: #8b90a0;
        break-inside: avoid;
    }

    .footer-thanks {
        font-weight: 700;
        color: #23252d;
        font-size: 10.5px;
        margin-bottom: 2px;
    }

    .footer-brand {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 999px;
        background: #f5f2fb;
        color: #4b4f5c;
        font-weight: 600;
        font-size: 9.5px;
    }

    .footer-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: linear-gradient(135deg, #f4a27d, #8b5cf6);
    }
</style>
</head>
<body>
    <div class="top-accent"></div>
    ${isPaid || isCancelled ? `<div class="watermark">${isPaid ? "PAID" : "CANCELLED"}</div>` : ""}

    <div class="page">
        <div class="content">
            <!-- Hero Header -->
            <div class="hero-card">
                <div class="brand-row">
                    <div class="brand-badge">${escapeHtml(businessInitials)}</div>
                    <div>
                        <div class="business-name">${escapeHtml(businessName)}</div>
                        <div class="business-details">
                            ${[business.email, business.phone].filter(Boolean).map(escapeHtml).join("  ·  ")}
                            ${businessAddressLines.length > 0 ? `<br />${businessAddressLines.join("<br />")}` : ""}
                        </div>
                        ${business.tax_number ? `<span class="meta-pill">GST / Tax ID: ${escapeHtml(business.tax_number)}</span>` : ""}
                    </div>
                </div>

                <div class="invoice-header-right">
                    <div class="invoice-eyebrow">${hasTax ? "TAX INVOICE" : "INVOICE"}</div>
                    <div class="invoice-number tabular">${escapeHtml(invoice.invoice_number || "INV")}</div>
                    <div>
                        <span class="status-badge">
                            <span class="status-dot"></span>
                            ${escapeHtml(statusMeta.label)}
                        </span>
                    </div>
                </div>
            </div>

            <!-- 3-Column Info Strip -->
            <div class="info-strip">
                <div class="info-card">
                    <div class="section-label">Bill To</div>
                    <div class="customer-name">${escapeHtml(customer.name || "—")}</div>
                    ${customer.company_name ? `<div class="customer-company">${escapeHtml(customer.company_name)}</div>` : ""}
                    <div class="customer-details">
                        ${[customer.email, customer.phone].filter(Boolean).map(escapeHtml).join("<br />")}
                        ${customerAddressLines.length > 0 ? `<br />${customerAddressLines.join("<br />")}` : ""}
                    </div>
                    ${customer.tax_number ? `<span class="meta-pill">GST / Tax ID: ${escapeHtml(customer.tax_number)}</span>` : ""}
                </div>

                <div class="info-card">
                    <div class="section-label">Invoice Details</div>
                    <div class="meta-grid">
                        <div class="meta-pair">
                            <span class="meta-key">Issue Date</span>
                            <span class="meta-val tabular">${formatDate(invoice.issue_date)}</span>
                        </div>
                        <div class="meta-pair">
                            <span class="meta-key">Due Date</span>
                            <span class="meta-val tabular">${formatDate(invoice.due_date)}</span>
                        </div>
                        <div class="meta-pair">
                            <span class="meta-key">Currency</span>
                            <span class="meta-val">${escapeHtml(currency)}</span>
                        </div>
                        <div class="meta-pair">
                            <span class="meta-key">Items</span>
                            <span class="meta-val tabular">${items.length}</span>
                        </div>
                    </div>
                </div>

                <div class="amount-card">
                    <div>
                        <div class="section-label">${amountTitle}</div>
                        <div class="amount-value tabular">${formatCurrency(totalAmount)}</div>
                    </div>
                    <div class="amount-caption">${amountCaption}</div>
                </div>
            </div>

            <!-- Line Items -->
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th class="col-num">#</th>
                            <th>Item &amp; Description</th>
                            <th class="col-right" style="width: 66px;">Qty</th>
                            <th class="col-right" style="width: 108px;">Unit Price</th>
                            <th class="col-right" style="width: 96px;">Tax</th>
                            <th class="col-right" style="width: 118px;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
            </div>

            <!-- Bottom Summary & Notes -->
            <div class="bottom-grid">
                <div>
                    ${amountInWords ? `
                        <div class="words-box">
                            <div class="section-label" style="margin-bottom: 4px;">Amount in Words</div>
                            <div class="words-text">${escapeHtml(amountInWords)}</div>
                        </div>
                    ` : ""}

                    ${invoice.notes ? `
                        <div class="note-block">
                            <div class="section-label" style="margin-bottom: 4px;">Notes</div>
                            <div class="note-text">${escapeHtml(invoice.notes)}</div>
                        </div>
                    ` : ""}

                    ${invoice.terms ? `
                        <div class="note-block">
                            <div class="section-label" style="margin-bottom: 4px;">Terms &amp; Conditions</div>
                            <div class="note-text">${escapeHtml(invoice.terms)}</div>
                        </div>
                    ` : ""}
                </div>

                <div>
                    <div class="totals-card">
                        <div class="total-row">
                            <span>Subtotal</span>
                            <strong class="tabular">${formatCurrency(subtotal)}</strong>
                        </div>
                        ${discountAmount > 0 ? `
                            <div class="total-row discount">
                                <span>Discount</span>
                                <strong class="tabular">−${formatCurrency(discountAmount)}</strong>
                            </div>
                        ` : ""}
                        <div class="total-row">
                            <span>Total Tax</span>
                            <strong class="tabular">${formatCurrency(taxAmount)}</strong>
                        </div>
                        <div class="grand-total">
                            <span>Grand Total</span>
                            <span class="tabular">${formatCurrency(totalAmount)}</span>
                        </div>
                        <div class="grand-sub">Inclusive of all applicable taxes · ${escapeHtml(currency)}</div>
                    </div>
                </div>
            </div>

            <!-- Online Payment Card -->
            ${showPaymentCard ? `
                <div class="pay-card">
                    <div>
                        <div class="pay-eyebrow">Online Payment</div>
                        <div class="pay-title">Pay securely in seconds</div>
                        <div class="pay-desc">UPI, Credit/Debit Cards, NetBanking &amp; Wallets · Instant receipt</div>
                        <div class="pay-url">${escapeHtml(invoice.payment_url)}</div>
                    </div>
                    <a class="pay-btn" href="${escapeHtml(invoice.payment_url)}">Pay Invoice &rarr;</a>
                </div>
            ` : ""}

            <div class="footer-spacer"></div>

            <!-- Footer -->
            <div class="footer">
                <div>
                    <div class="footer-thanks">Thank you for your business!</div>
                    <div>
                        Questions about this invoice? Contact ${escapeHtml(business.email || businessName)}${business.phone ? ` · ${escapeHtml(business.phone)}` : ""}
                    </div>
                </div>
                <div class="footer-brand">
                    <span class="footer-dot"></span>
                    <span>Generated with Vouchr</span>
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
};

const generateInvoicePdf = async (invoice) => {
    const html = buildInvoiceHtml(invoice);

    const browser = await puppeteer.launch({
        headless: true,
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
        ],
    });

    try {
        const page = await browser.newPage();

        await page.setContent(html, {
            waitUntil: "load",
        });

        const pdfBuffer = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
                top: "0mm",
                right: "0mm",
                bottom: "0mm",
                left: "0mm",
            },
        });

        return pdfBuffer;
    } finally {
        await browser.close();
    }
};

module.exports = {
    generateInvoicePdf,
    buildInvoiceHtml,
};