const escapeHtml = (value) => {
    if (value === null || value === undefined) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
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

const formatCurrency = (amount, currencyCode = "INR") => {
    const currency = String(currencyCode || "INR").toUpperCase();
    const locale = currency === "INR" ? "en-IN" : "en-US";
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
    if (Number.isNaN(parsed.getTime())) return String(date);
    return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getStatusBadge = (status) => {
    const key = String(status || "draft").toLowerCase();
    const map = {
        paid: { label: "PAID", bg: "#e8f8f1", color: "#0f7d52", border: "#bbf0d8" },
        sent: { label: "SENT", bg: "#eaf3fd", color: "#1d4ed8", border: "#c8e0fb" },
        pending: { label: "PENDING", bg: "#fff4e0", color: "#b45309", border: "#fde2ad" },
        overdue: { label: "OVERDUE", bg: "#fdecef", color: "#c81e45", border: "#facad4" },
        cancelled: { label: "CANCELLED", bg: "#f3f4f6", color: "#4b5563", border: "#e5e7eb" },
        draft: { label: "DUE", bg: "#f0ebfd", color: "#5538a8", border: "#dfd4fa" },
    };
    return map[key] || map.draft;
};

const wrapEmailLayout = ({ preheader, title, business, bodyHtml }) => {
    const businessName = business?.business_name || "Vouchr";
    const contactParts = [business?.email, business?.phone].filter(Boolean).map(escapeHtml);

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f1f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14151a;-webkit-font-smoothing:antialiased;">
  <!-- Hidden inbox preview text -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">
    ${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f1f8;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e6e2ee;box-shadow:0 12px 36px rgba(20,21,26,0.06);">
          <!-- Pastel Aurora Accent Bar -->
          <tr>
            <td style="height:6px;background-color:#c9b8fb;background-image:linear-gradient(90deg,#f8c6a5 0%,#c9b8fb 36%,#a9cbff 70%,#f4b8dc 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:30px 32px 26px;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 32px;background-color:#faf9fc;border-top:1px solid #eeebf4;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-size:11.5px;color:#6e7280;line-height:1.55;">
                    <strong style="color:#23252d;">${escapeHtml(businessName)}</strong>
                    ${contactParts.length > 0 ? `<br />${contactParts.join(" &middot; ")}` : ""}
                  </td>
                  <td align="right" valign="middle" style="white-space:nowrap;">
                    <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:#f0ebfd;color:#5538a8;font-size:10.5px;font-weight:700;letter-spacing:0.02em;">
                      Sent with Vouchr
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;margin-top:14px;">
          <tr>
            <td align="center" style="font-size:11px;color:#8b90a0;">
              This is an automated billing email sent on behalf of ${escapeHtml(businessName)}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const buildInvoiceEmailHtml = ({ invoice, business, customer, paymentUrl }) => {
    const biz = business || invoice.business || {};
    const cust = customer || invoice.customer || {};
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const currency = String(biz.currency || "INR").toUpperCase();
    const statusKey = String(invoice.status || "sent").toLowerCase();
    const isPaid = statusKey === "paid";
    const isCancelled = statusKey === "cancelled";
    const statusMeta = getStatusBadge(statusKey);
    const showPayButton = Boolean(paymentUrl) && !isPaid && !isCancelled;

    const totalFormatted = formatCurrency(invoice.total_amount, currency);
    const subtotalFormatted = formatCurrency(invoice.subtotal, currency);
    const taxFormatted = formatCurrency(invoice.tax_amount, currency);
    const discountAmount = Number(invoice.discount_amount || 0);
    const businessName = biz.business_name || "Vouchr";
    const customerName = cust.name || "there";
    const dueLabel = invoice.due_date ? formatDate(invoice.due_date) : "Upon receipt";
    const issueLabel = formatDate(invoice.issue_date);

    const previewItems = items.slice(0, 4);
    const remainingCount = items.length - previewItems.length;

    const itemsPreviewHtml =
        previewItems.length > 0
            ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;border:1px solid #ece8f3;border-radius:14px;overflow:hidden;border-collapse:separate;">
                <tr>
                  <td style="padding:10px 14px;background-color:#f5f2fb;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#5b606e;border-bottom:1px solid #ece8f3;">
                    Description
                  </td>
                  <td align="right" style="padding:10px 14px;background-color:#f5f2fb;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#5b606e;border-bottom:1px solid #ece8f3;width:60px;">
                    Qty
                  </td>
                  <td align="right" style="padding:10px 14px;background-color:#f5f2fb;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#5b606e;border-bottom:1px solid #ece8f3;width:110px;">
                    Amount
                  </td>
                </tr>
                ${previewItems
                .map((item) => {
                    const qty = Number(item.quantity || 0);
                    const qtyText = Number.isInteger(qty) ? String(qty) : qty.toFixed(2);
                    return `
                          <tr>
                            <td style="padding:10px 14px;font-size:13px;color:#14151a;font-weight:500;border-bottom:1px solid #f2eff7;">
                              ${escapeHtml(item.description || "Item")}
                            </td>
                            <td align="right" style="padding:10px 14px;font-size:12.5px;color:#6e7280;border-bottom:1px solid #f2eff7;font-variant-numeric:tabular-nums;">
                              ${qtyText}
                            </td>
                            <td align="right" style="padding:10px 14px;font-size:13px;color:#14151a;font-weight:600;border-bottom:1px solid #f2eff7;font-variant-numeric:tabular-nums;">
                              ${formatCurrency(item.total_amount, currency)}
                            </td>
                          </tr>
                        `;
                })
                .join("")}
                ${remainingCount > 0
                ? `
                          <tr>
                            <td colspan="3" style="padding:9px 14px;font-size:11.5px;color:#6e7280;background-color:#faf9fc;border-bottom:1px solid #f2eff7;">
                              + ${remainingCount} more item${remainingCount > 1 ? "s" : ""} listed in the attached PDF
                            </td>
                          </tr>
                        `
                : ""
            }
                <tr>
                  <td colspan="2" align="right" style="padding:8px 14px 4px;font-size:12px;color:#6e7280;">Subtotal</td>
                  <td align="right" style="padding:8px 14px 4px;font-size:12px;color:#23252d;font-weight:600;font-variant-numeric:tabular-nums;">${subtotalFormatted}</td>
                </tr>
                ${discountAmount > 0
                ? `
                          <tr>
                            <td colspan="2" align="right" style="padding:3px 14px;font-size:12px;color:#0f7d52;">Discount</td>
                            <td align="right" style="padding:3px 14px;font-size:12px;color:#0f7d52;font-weight:600;font-variant-numeric:tabular-nums;">&minus;${formatCurrency(discountAmount, currency)}</td>
                          </tr>
                        `
                : ""
            }
                <tr>
                  <td colspan="2" align="right" style="padding:3px 14px 8px;font-size:12px;color:#6e7280;">Tax</td>
                  <td align="right" style="padding:3px 14px 8px;font-size:12px;color:#23252d;font-weight:600;font-variant-numeric:tabular-nums;">${taxFormatted}</td>
                </tr>
                <tr>
                  <td colspan="2" align="right" style="padding:10px 14px 12px;font-size:13px;font-weight:700;color:#14151a;background-color:#faf9fc;border-top:1px solid #ece8f3;">Total</td>
                  <td align="right" style="padding:10px 14px 12px;font-size:14px;font-weight:800;color:#14151a;background-color:#faf9fc;border-top:1px solid #ece8f3;font-variant-numeric:tabular-nums;">${totalFormatted}</td>
                </tr>
              </table>
            `
            : "";

    const bodyHtml = `
      <!-- Brand Header -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td valign="middle">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td valign="middle" style="padding-right:12px;">
                  <div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:12px;background-color:#14151a;color:#ffffff;font-size:14px;font-weight:800;letter-spacing:-0.02em;">
                    ${escapeHtml(getInitials(businessName))}
                  </div>
                </td>
                <td valign="middle">
                  <div style="font-size:17px;font-weight:800;color:#14151a;letter-spacing:-0.02em;line-height:1.2;">
                    ${escapeHtml(businessName)}
                  </div>
                  <div style="font-size:10.5px;font-weight:700;color:#8b90a0;letter-spacing:0.12em;text-transform:uppercase;margin-top:2px;">
                    Invoice ${escapeHtml(invoice.invoice_number)}
                  </div>
                </td>
              </tr>
            </table>
          </td>
          <td align="right" valign="middle">
            <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:${statusMeta.bg};color:${statusMeta.color};border:1px solid ${statusMeta.border};font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
              ${escapeHtml(statusMeta.label)}
            </span>
          </td>
        </tr>
      </table>

      <!-- Greeting -->
      <div style="margin-top:24px;font-size:14.5px;line-height:1.65;color:#23252d;">
        Hello <strong>${escapeHtml(customerName)}</strong>,
      </div>
      <div style="margin-top:8px;font-size:14px;line-height:1.65;color:#5b606e;">
        ${isPaid
            ? `Thank you for your payment! Your paid invoice <strong style="color:#14151a;">${escapeHtml(invoice.invoice_number)}</strong> from <strong style="color:#14151a;">${escapeHtml(businessName)}</strong> is attached below for your records.`
            : `Here is your invoice <strong style="color:#14151a;">${escapeHtml(invoice.invoice_number)}</strong> from <strong style="color:#14151a;">${escapeHtml(businessName)}</strong>. You can review the summary below or download the attached PDF.`
        }
      </div>

      <!-- Hero Amount Card -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;border-radius:16px;overflow:hidden;background-color:${isPaid ? "#e8f8f1" : isCancelled ? "#f3f4f6" : "#14151a"};border:1px solid ${isPaid ? "#bbf0d8" : isCancelled ? "#e5e7eb" : "#14151a"};">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td valign="middle">
                  <div style="font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${isPaid ? "#0f7d52" : isCancelled ? "#6b7280" : "rgba(255,255,255,0.62)"};">
                    ${isPaid ? "Amount Paid" : isCancelled ? "Invoice Total" : "Amount Due"}
                  </div>
                  <div style="margin-top:4px;font-size:28px;font-weight:800;letter-spacing:-0.03em;color:${isPaid ? "#0f5132" : isCancelled ? "#374151" : "#ffffff"};font-variant-numeric:tabular-nums;">
                    ${totalFormatted}
                  </div>
                </td>
                <td align="right" valign="middle" style="font-size:12px;line-height:1.7;color:${isPaid ? "#0f5132" : isCancelled ? "#4b5563" : "rgba(255,255,255,0.82)"};">
                  <div><span style="color:${isPaid ? "#0f7d52" : isCancelled ? "#6b7280" : "rgba(255,255,255,0.55)"};">Issued:</span> <strong>${issueLabel}</strong></div>
                  <div><span style="color:${isPaid ? "#0f7d52" : isCancelled ? "#6b7280" : "rgba(255,255,255,0.55)"};">Due:</span> <strong>${dueLabel}</strong></div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      ${itemsPreviewHtml}

      ${showPayButton
            ? `
                <!-- Primary CTA -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
                  <tr>
                    <td align="center">
                      <a href="${escapeHtml(paymentUrl)}" style="display:inline-block;padding:13px 30px;border-radius:999px;background-color:#14151a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.01em;">
                        View &amp; Pay Invoice &rarr;
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding-top:10px;font-size:11.5px;color:#6e7280;">
                      Pay securely via UPI, Cards, NetBanking &amp; Wallets
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding-top:8px;font-size:10.5px;color:#8b90a0;word-break:break-all;">
                      Button not working? Copy this link: <a href="${escapeHtml(paymentUrl)}" style="color:#5538a8;text-decoration:underline;">${escapeHtml(paymentUrl)}</a>
                    </td>
                  </tr>
                </table>
              `
            : ""
        }

      <!-- Attachment Pill -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;">
        <tr>
          <td style="padding:11px 14px;border-radius:12px;background-color:#f8f6fc;border:1px solid #e9e4f3;font-size:12px;color:#4b4f5c;">
            &#128206;&nbsp; PDF attached: <strong style="color:#14151a;">${escapeHtml(invoice.invoice_number)}.pdf</strong>
          </td>
        </tr>
      </table>

      <div style="margin-top:22px;font-size:13.5px;color:#5b606e;line-height:1.6;">
        Thank you for your business!<br />
        <strong style="color:#14151a;">${escapeHtml(businessName)}</strong>
      </div>
    `;

    return wrapEmailLayout({
        preheader: `Invoice ${invoice.invoice_number} for ${totalFormatted}${invoice.due_date && !isPaid ? ` · Due ${dueLabel}` : ""}`,
        title: `Invoice ${invoice.invoice_number} from ${businessName}`,
        business: biz,
        bodyHtml,
    });
};

const buildInvoiceEmailText = ({ invoice, business, customer, paymentUrl }) => {
    const biz = business || invoice.business || {};
    const cust = customer || invoice.customer || {};
    const currency = String(biz.currency || "INR").toUpperCase();
    const totalFormatted = formatCurrency(invoice.total_amount, currency);
    const lines = [
        `Hello ${cust.name || "there"},`,
        "",
        `Please find invoice ${invoice.invoice_number} from ${biz.business_name || "Vouchr"} attached as a PDF.`,
        "",
        `Invoice Number: ${invoice.invoice_number}`,
        `Amount: ${totalFormatted}`,
        `Issue Date: ${formatDate(invoice.issue_date)}`,
    ];
    if (invoice.due_date) lines.push(`Due Date: ${formatDate(invoice.due_date)}`);
    if (paymentUrl && invoice.status !== "paid" && invoice.status !== "cancelled") {
        lines.push("", `Pay online: ${paymentUrl}`);
    }
    lines.push("", "Thank you for your business!", biz.business_name || "Vouchr");
    return lines.join("\n");
};

const buildPaymentReceiptEmailHtml = ({ invoice, business, customer, payment }) => {
    const biz = business || {};
    const cust = customer || {};
    const currency = String(payment?.currency || biz.currency || "INR").toUpperCase();
    const amountFormatted = formatCurrency(payment?.amount, currency);
    const businessName = biz.business_name || "Vouchr";
    const customerName = cust.name || "there";
    const paidDate = formatDate(payment?.paid_at || new Date());
    const methodLabel = String(payment?.method || "online").toUpperCase();

    const bodyHtml = `
      <!-- Brand Header -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td valign="middle">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td valign="middle" style="padding-right:12px;">
                  <div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:12px;background-color:#14151a;color:#ffffff;font-size:14px;font-weight:800;">
                    ${escapeHtml(getInitials(businessName))}
                  </div>
                </td>
                <td valign="middle">
                  <div style="font-size:17px;font-weight:800;color:#14151a;letter-spacing:-0.02em;line-height:1.2;">
                    ${escapeHtml(businessName)}
                  </div>
                  <div style="font-size:10.5px;font-weight:700;color:#8b90a0;letter-spacing:0.12em;text-transform:uppercase;margin-top:2px;">
                    Payment Receipt
                  </div>
                </td>
              </tr>
            </table>
          </td>
          <td align="right" valign="middle">
            <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:#e8f8f1;color:#0f7d52;border:1px solid #bbf0d8;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
              &#10003;&nbsp; PAID
            </span>
          </td>
        </tr>
      </table>

      <!-- Success Hero Card -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;border-radius:16px;background-color:#e8f8f1;background-image:linear-gradient(135deg,#eafaf3 0%,#f2fcf8 100%);border:1px solid #bbf0d8;">
        <tr>
          <td align="center" style="padding:26px 22px;">
            <div style="width:44px;height:44px;line-height:44px;text-align:center;border-radius:999px;background-color:#0f7d52;color:#ffffff;font-size:20px;font-weight:700;margin:0 auto 10px;">
              &#10003;
            </div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#0f7d52;">
              Payment Confirmed
            </div>
            <div style="margin-top:4px;font-size:30px;font-weight:800;color:#0f5132;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;">
              ${amountFormatted}
            </div>
            <div style="margin-top:6px;font-size:13px;color:#1f6f4f;">
              Thank you, <strong>${escapeHtml(customerName)}</strong>! We received your payment for <strong>${escapeHtml(invoice.invoice_number)}</strong>.
            </div>
          </td>
        </tr>
      </table>

      <!-- Receipt Breakdown -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;border:1px solid #ece8f3;border-radius:14px;overflow:hidden;border-collapse:separate;">
        <tr>
          <td style="padding:11px 16px;font-size:12.5px;color:#6e7280;border-bottom:1px solid #f2eff7;">Invoice Number</td>
          <td align="right" style="padding:11px 16px;font-size:13px;font-weight:700;color:#14151a;border-bottom:1px solid #f2eff7;">${escapeHtml(invoice.invoice_number)}</td>
        </tr>
        <tr>
          <td style="padding:11px 16px;font-size:12.5px;color:#6e7280;border-bottom:1px solid #f2eff7;">Transaction ID</td>
          <td align="right" style="padding:11px 16px;border-bottom:1px solid #f2eff7;">
            <span style="display:inline-block;padding:2px 8px;border-radius:6px;background-color:#f5f2fb;color:#23252d;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11.5px;">
              ${escapeHtml(payment?.transaction_id || "—")}
            </span>
          </td>
        </tr>
        <tr>
          <td style="padding:11px 16px;font-size:12.5px;color:#6e7280;border-bottom:1px solid #f2eff7;">Payment Method</td>
          <td align="right" style="padding:11px 16px;font-size:12.5px;font-weight:700;color:#14151a;border-bottom:1px solid #f2eff7;">${escapeHtml(methodLabel)}</td>
        </tr>
        <tr>
          <td style="padding:11px 16px;font-size:12.5px;color:#6e7280;border-bottom:1px solid #f2eff7;">Payment Date</td>
          <td align="right" style="padding:11px 16px;font-size:12.5px;font-weight:700;color:#14151a;border-bottom:1px solid #f2eff7;">${paidDate}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:13px;font-weight:700;color:#14151a;background-color:#faf9fc;">Amount Paid</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:800;color:#0f7d52;background-color:#faf9fc;font-variant-numeric:tabular-nums;">${amountFormatted}</td>
        </tr>
      </table>

      <div style="margin-top:22px;font-size:13px;color:#5b606e;line-height:1.6;">
        Keep this email as your official payment receipt. If you have any questions, just reply to this email.<br /><br />
        Warm regards,<br />
        <strong style="color:#14151a;">${escapeHtml(businessName)}</strong>
      </div>
    `;

    return wrapEmailLayout({
        preheader: `Payment of ${amountFormatted} received for ${invoice.invoice_number}`,
        title: `Payment Receipt — ${invoice.invoice_number}`,
        business: biz,
        bodyHtml,
    });
};

const buildPaymentReceiptEmailText = ({ invoice, business, customer, payment }) => {
    const biz = business || {};
    const cust = customer || {};
    const currency = String(payment?.currency || biz.currency || "INR").toUpperCase();
    const amountFormatted = formatCurrency(payment?.amount, currency);
    return [
        `Hello ${cust.name || "there"},`,
        "",
        `We received your payment for invoice ${invoice.invoice_number} from ${biz.business_name || "Vouchr"}.`,
        "",
        `Amount Paid: ${amountFormatted}`,
        `Transaction ID: ${payment?.transaction_id || "—"}`,
        `Method: ${String(payment?.method || "online").toUpperCase()}`,
        `Status: Paid`,
        "",
        "Thank you for your business!",
        biz.business_name || "Vouchr",
    ].join("\n");
};

module.exports = {
    buildInvoiceEmailHtml,
    buildInvoiceEmailText,
    buildPaymentReceiptEmailHtml,
    buildPaymentReceiptEmailText,
};