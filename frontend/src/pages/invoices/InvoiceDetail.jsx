import { useEffect, useState } from "react";
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    ChevronDown,
    Copy,
    CreditCard,
    Download,
    ExternalLink,
    Pencil,
    Printer,
    Send,
} from "lucide-react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";

import {
    downloadInvoicePdf,
    getInvoiceById,
    sendInvoice,
    updateInvoiceStatus,
} from "../../services/api";
import Loader from "../../components/Loader";
import { useToast } from "../../components/ToastContext";
import { formatCurrency, formatShortDate, getStatusStyle } from "../../utils/format";

function InvoiceDetail() {
    const navigate = useNavigate();
    const toast = useToast();
    const { business, currency = "INR" } = useOutletContext() || {};
    const { id } = useParams();

    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [sendingInvoice, setSendingInvoice] = useState(false);
    const [copiedPayLink, setCopiedPayLink] = useState(false);

    useEffect(() => {
        const loadInvoice = async () => {
            try {
                setLoading(true);
                const response = await getInvoiceById(id);
                setInvoice(response.data.invoice);
            } catch (error) {
                const msg = error.message || "Failed to load invoice";
                setError(msg);
                toast.error(msg, "Load failed");
            } finally {
                setLoading(false);
            }
        };
        loadInvoice();

        const onDataChanged = (e) => {
            const entity = e?.detail?.entity;
            if (!entity || entity === "invoices") loadInvoice();
        };
        window.addEventListener("vouchr:data-changed", onDataChanged);
        return () => window.removeEventListener("vouchr:data-changed", onDataChanged);
    }, [id]);

    const handleStatusChange = async (event) => {
        const newStatus = event.target.value;
        if (!newStatus || newStatus === invoice.status) return;

        try {
            setUpdatingStatus(true);
            setError("");
            const response = await updateInvoiceStatus(invoice.id, newStatus);
            setInvoice((current) => ({
                ...current,
                status: response.data.invoice.status,
            }));
            toast.success(`${invoice.invoice_number} marked as ${newStatus}.`, "Status updated");
        } catch (error) {
            const msg = error.message || "Failed to update invoice status";
            setError(msg);
            toast.error(msg, "Update failed");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleDownloadPdf = async () => {
        try {
            setDownloadingPdf(true);
            setError("");
            const blob = await downloadInvoicePdf(invoice.id);
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${invoice.invoice_number}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success(`${invoice.invoice_number}.pdf saved.`, "PDF downloaded");
        } catch (error) {
            const msg = error.message || "Failed to download invoice PDF";
            setError(msg);
            toast.error(msg, "Download failed");
        } finally {
            setDownloadingPdf(false);
        }
    };

    const handleSendInvoice = async () => {
        try {
            setSendingInvoice(true);
            setError("");
            const response = await sendInvoice(invoice.id);
            setInvoice((current) => ({
                ...current,
                status: response.data?.status || "sent",
            }));
            const msg = `Invoice emailed to ${invoice.customer?.email}.`;
            toast.success(msg, "Invoice sent");
        } catch (error) {
            const msg = error.message || "Failed to send invoice";
            setError(msg);
            toast.error(msg, "Send failed");
        } finally {
            setSendingInvoice(false);
        }
    };

    const handleCopyPayLink = async () => {
        if (!invoice?.public_token) return;
        const payUrl = `${window.location.origin}/pay/${invoice.public_token}`;
        try {
            await navigator.clipboard.writeText(payUrl);
            setCopiedPayLink(true);
            toast.success("Public payment link copied to clipboard.", "Pay link copied");
            setTimeout(() => setCopiedPayLink(false), 2000);
        } catch {
            toast.error("Could not copy link. Please copy it manually.", "Copy failed");
        }
    };

    if (loading) {
        return <Loader fullScreen />;
    }

    if (!invoice && error) {
        return (
            <div className="space-y-4">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="vouchr-btn-secondary text-xs"
                >
                    <ArrowLeft size={15} /> Back to invoices
                </button>
                <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] p-5 text-sm text-[#c81e45]">
                    {error || "Invoice not found"}
                </div>
            </div>
        );
    }

    if (!invoice) return null;

    const statusStyle = getStatusStyle(invoice.status);

    return (
        <div className="w-full space-y-5 vouchr-fade-up">
            {/* Toolbar with Edit, Send Email, Download PDF, Print & Status */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="vouchr-btn-secondary py-2 px-4 text-xs"
                >
                    <ArrowLeft size={15} />
                    Back to invoices
                </button>

                <div className="flex flex-wrap items-center gap-2">
                    {!["paid", "cancelled"].includes(invoice.status) && (
                        <button
                            type="button"
                            onClick={() => navigate(`/invoices/${invoice.id}/edit`)}
                            className="vouchr-btn-secondary py-2 px-3.5 text-xs"
                        >
                            <Pencil size={13} />
                            Edit
                        </button>
                    )}

                    {invoice.public_token && (
                        <>
                            <button
                                type="button"
                                onClick={handleCopyPayLink}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f7ef] px-3.5 py-2 text-xs font-semibold text-[#0f7d52] transition hover:bg-[#d1f2e3] cursor-pointer"
                                title="Copy public payment link to share with customer"
                            >
                                {copiedPayLink ? <Check size={13} /> : <Copy size={13} />}
                                {copiedPayLink ? "Copied!" : "Copy Pay Link"}
                            </button>
                            <a
                                href={`/pay/${invoice.public_token}`}
                                target="_blank"
                                rel="noreferrer"
                                className="vouchr-btn-secondary py-2 px-3 text-xs"
                                title="Open customer payment page"
                            >
                                <ExternalLink size={13} />
                            </a>
                        </>
                    )}

                    <button
                        type="button"
                        onClick={handleSendInvoice}
                        disabled={sendingInvoice || !invoice.customer?.email}
                        title={!invoice.customer?.email ? "Customer email required to send" : "Email invoice PDF"}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eefe] px-3.5 py-2 text-xs font-semibold text-[#5538a8] transition hover:bg-[#e7dffd] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        <Send size={13} />
                        {sendingInvoice ? "Sending..." : "Send Invoice"}
                    </button>

                    <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={downloadingPdf}
                        className="vouchr-btn-primary py-2 px-4 text-xs"
                    >
                        <Download size={13} />
                        {downloadingPdf ? "Generating..." : "Download PDF"}
                    </button>

                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="vouchr-btn-secondary py-2 px-3 text-xs"
                        title="Print invoice"
                    >
                        <Printer size={14} />
                    </button>

                    <div className="relative">
                        <select
                            value={invoice.status}
                            onChange={handleStatusChange}
                            disabled={updatingStatus}
                            className={`appearance-none rounded-full py-2 pl-4 pr-9 text-xs font-semibold capitalize outline-none transition cursor-pointer disabled:opacity-60 ${statusStyle.bg} ${statusStyle.text}`}
                        >
                            <option value="draft">Draft</option>
                            <option value="sent">Sent</option>
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="overdue">Overdue</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                        <ChevronDown
                            size={14}
                            className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${statusStyle.text}`}
                        />
                    </div>
                </div>
            </div>

            {/* Printable Invoice Sheet */}
            <div className="vouchr-card print-sheet overflow-hidden p-6 sm:p-10">
                <div className="flex flex-col justify-between gap-6 border-b border-ink/[0.06] pb-8 sm:flex-row">
                    <div>
                        <div className="mb-4 flex items-center gap-2.5">
                            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-ink shadow-xs">
                                <img
                                    src="/vouchr-logo.svg"
                                    alt="Vouchr"
                                    className="h-7 w-7 object-contain"
                                />
                            </div>
                            <span className="text-base font-bold tracking-tight text-ink">
                                {business?.business_name || "Vouchr"}
                            </span>
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight text-ink">INVOICE</h2>
                        <p className="mt-1 text-sm font-semibold text-muted">{invoice.invoice_number}</p>
                        {business?.tax_number && (
                            <p className="mt-1 text-xs text-subtle">Tax ID: {business.tax_number}</p>
                        )}
                    </div>

                    <div className="text-left sm:text-right">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                            {statusStyle.label}
                        </span>
                        <div className="mt-4 space-y-2 text-xs">
                            <div>
                                <span className="text-subtle">Issue Date: </span>
                                <span className="font-semibold text-ink">{formatShortDate(invoice.issue_date)}</span>
                            </div>
                            {invoice.due_date && (
                                <div>
                                    <span className="text-subtle">Due Date: </span>
                                    <span className="font-semibold text-ink">{formatShortDate(invoice.due_date)}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 border-b border-ink/[0.06] py-7 sm:grid-cols-2">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                            Bill To
                        </p>
                        <h3 className="mt-2.5 text-base font-bold text-ink">
                            {invoice.customer?.name}
                        </h3>
                        {invoice.customer?.company_name && (
                            <p className="mt-0.5 text-sm text-muted">{invoice.customer.company_name}</p>
                        )}
                        {invoice.customer?.email && (
                            <p className="mt-1 text-xs text-muted">{invoice.customer.email}</p>
                        )}
                        {invoice.customer?.phone && (
                            <p className="mt-0.5 text-xs text-muted">{invoice.customer.phone}</p>
                        )}
                        {invoice.customer?.address && (
                            <p className="mt-2 max-w-sm whitespace-pre-line text-xs text-muted">
                                {invoice.customer.address}
                            </p>
                        )}
                    </div>

                    <div className="vouchr-tint-peach flex flex-col justify-center rounded-2xl p-5 sm:items-end sm:text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                            Amount Due
                        </p>
                        <p className="mt-1.5 text-3xl font-bold tracking-tight text-ink tabular-nums">
                            {formatCurrency(invoice.total_amount, currency)}
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto py-7">
                    <table className="w-full min-w-[560px]">
                        <thead>
                            <tr className="border-b border-ink/[0.06] text-left text-[11px] font-semibold uppercase tracking-wide text-subtle">
                                <th className="pb-3">Description</th>
                                <th className="pb-3 text-right">Qty</th>
                                <th className="pb-3 text-right">Unit Price</th>
                                <th className="pb-3 text-right">Tax</th>
                                <th className="pb-3 text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoice.items?.map((item) => (
                                <tr key={item.id} className="border-b border-ink/[0.04] last:border-b-0">
                                    <td className="py-4 text-sm font-semibold text-ink">{item.description}</td>
                                    <td className="py-4 text-right text-sm text-muted tabular-nums">{item.quantity}</td>
                                    <td className="py-4 text-right text-sm text-muted tabular-nums">
                                        {formatCurrency(item.unit_price, currency)}
                                    </td>
                                    <td className="py-4 text-right text-sm text-muted tabular-nums">{item.tax_rate}%</td>
                                    <td className="py-4 text-right text-sm font-bold text-ink tabular-nums">
                                        {formatCurrency(item.total_amount, currency)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex justify-end border-t border-ink/[0.06] pt-6">
                    <div className="w-full max-w-xs space-y-2.5 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted">Subtotal</span>
                            <span className="font-semibold text-ink tabular-nums">{formatCurrency(invoice.subtotal, currency)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted">Tax</span>
                            <span className="font-semibold text-ink tabular-nums">{formatCurrency(invoice.tax_amount, currency)}</span>
                        </div>
                        <div className="flex items-baseline justify-between border-t border-ink/[0.08] pt-3">
                            <span className="font-bold text-ink">Total</span>
                            <span className="text-xl font-bold text-ink tabular-nums">
                                {formatCurrency(invoice.total_amount, currency)}
                            </span>
                        </div>
                    </div>
                </div>

                {(invoice.notes || invoice.terms) && (
                    <div className="mt-8 grid gap-6 border-t border-ink/[0.06] pt-6 sm:grid-cols-2">
                        {invoice.notes && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wide text-subtle">Notes</h4>
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-muted">
                                    {invoice.notes}
                                </p>
                            </div>
                        )}
                        {invoice.terms && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wide text-subtle">Terms & Conditions</h4>
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-muted">
                                    {invoice.terms}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Payment History (recorded online transactions) */}
            {Array.isArray(invoice.payments) && invoice.payments.length > 0 && (
                <div className="no-print vouchr-card p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e6f7ef] text-[#0f7d52]">
                                <CreditCard size={17} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-ink">Payment History</h3>
                                <p className="text-xs text-muted">
                                    Automated transactions verified directly with your payment gateway.
                                </p>
                            </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f7ef] px-3 py-1 text-[11px] font-semibold text-[#0f7d52]">
                            <CheckCircle2 size={12} />
                            {invoice.payments.length} {invoice.payments.length === 1 ? "payment" : "payments"}
                        </span>
                    </div>

                    <div className="mt-5 overflow-x-auto">
                        <table className="w-full min-w-[560px]">
                            <thead>
                                <tr className="border-b border-ink/[0.06] text-left text-[11px] font-semibold uppercase tracking-wide text-subtle">
                                    <th className="pb-3">Transaction ID</th>
                                    <th className="pb-3">Provider</th>
                                    <th className="pb-3">Method</th>
                                    <th className="pb-3">Date</th>
                                    <th className="pb-3">Status</th>
                                    <th className="pb-3 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoice.payments.map((payment) => {
                                    const pStatus = String(payment.status || "captured").toLowerCase();
                                    const badge =
                                        pStatus === "captured"
                                            ? "bg-[#e6f7ef] text-[#0f7d52]"
                                            : pStatus === "refunded"
                                                ? "bg-[#fff1e4] text-[#b45309]"
                                                : "bg-[#fdecef] text-[#c81e45]";
                                    return (
                                        <tr
                                            key={payment.id || payment.transaction_id}
                                            className="border-b border-ink/[0.04] last:border-b-0"
                                        >
                                            <td className="py-3.5 font-mono text-xs font-semibold text-ink">
                                                {payment.transaction_id || "—"}
                                            </td>
                                            <td className="py-3.5 text-xs font-medium capitalize text-muted">
                                                {payment.provider || "razorpay"}
                                            </td>
                                            <td className="py-3.5 text-xs font-medium uppercase text-muted">
                                                {payment.method || "—"}
                                            </td>
                                            <td className="py-3.5 text-xs text-muted">
                                                {payment.paid_at ? formatShortDate(payment.paid_at) : "—"}
                                            </td>
                                            <td className="py-3.5">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${badge}`}>
                                                    {pStatus}
                                                </span>
                                            </td>
                                            <td className="py-3.5 text-right text-sm font-bold text-ink tabular-nums">
                                                {formatCurrency(payment.amount, payment.currency || currency)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default InvoiceDetail;