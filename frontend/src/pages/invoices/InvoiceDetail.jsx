import { useEffect, useState } from "react";
import {
    ArrowLeft,
    CheckCircle2,
    ChevronDown,
    CreditCard,
    Download,
    FileEdit,
    FileText,
    Send,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getInvoiceById,
    updateInvoiceStatus,
    downloadInvoicePdf,
    sendInvoice,
} from "../../services/api";
import Loader from "../../components/Loader";

function InvoiceDetail() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [sendingInvoice, setSendingInvoice] = useState(false);

    useEffect(() => {
        const loadInvoice = async () => {
            try {
                setLoading(true);

                const response = await getInvoiceById(id);

                setInvoice(response.data.invoice);
            } catch (error) {
                setError(
                    error.message || "Failed to load invoice"
                );
            } finally {
                setLoading(false);
            }
        };

        loadInvoice();
    }, [id]);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));
    };

    const handleStatusChange = async (event) => {
        const newStatus = event.target.value;

        if (!newStatus || newStatus === invoice.status) {
            return;
        }

        try {
            setUpdatingStatus(true);
            setError("");

            const response = await updateInvoiceStatus(
                invoice.id,
                newStatus
            );

            setInvoice((currentInvoice) => ({
                ...currentInvoice,
                status: response.data.invoice.status,
            }));
        } catch (error) {
            setError(
                error.message || "Failed to update invoice status"
            );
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
        } catch (error) {
            setError(
                error.message || "Failed to download invoice PDF"
            );
        } finally {
            setDownloadingPdf(false);
        }
    };

    const handleSendInvoice = async () => {
        try {
            setSendingInvoice(true);
            setError("");

            const response = await sendInvoice(invoice.id);

            setInvoice((currentInvoice) => ({
                ...currentInvoice,
                status: response.data.status,
            }));
        } catch (error) {
            setError(
                error.message || "Failed to send invoice"
            );

            console.log(error);
        } finally {
            setSendingInvoice(false);
        }
    };

    const getStatusClass = (status) => {
        switch (status?.toLowerCase()) {
            case "paid":
                return "border-success/20 bg-success/5 text-success";

            case "overdue":
                return "border-danger/20 bg-danger/5 text-danger";

            case "cancelled":
                return "border-border bg-cream text-muted";

            case "pending":
                return "border-yellow/40 bg-yellow-light text-ink";

            case "sent":
                return "border-border bg-cream text-dark";

            case "draft":
            default:
                return "border-border bg-white text-muted";
        }
    };

    if (loading) {
        return <Loader fullScreen />;
    }

    if (error || !invoice) {
        return (
            <div className="mx-auto max-w-5xl space-y-5">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-ink"
                >
                    <ArrowLeft size={17} />
                    Back to invoices
                </button>

                <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm leading-6 text-danger">
                    {error || "Invoice not found"}
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            {/* Top Navigation & Actions */}
            <div className="flex flex-col gap-4">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted transition hover:text-ink"
                >
                    <ArrowLeft size={18} />
                    Back to invoices
                </button>

                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                `/invoices/${invoice.id}/edit`
                            )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-border-dark hover:bg-cream"
                    >
                        <FileEdit size={16} />
                        Edit Invoice
                    </button>

                    <button
                        type="button"
                        onClick={handleSendInvoice}
                        disabled={
                            sendingInvoice ||
                            !invoice.customer?.email
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-yellow-dark disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Send size={16} />

                        {sendingInvoice
                            ? "Sending..."
                            : "Send Invoice"}
                    </button>

                    <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={downloadingPdf}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-dark disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Download size={16} />

                        {downloadingPdf
                            ? "Generating..."
                            : "Download PDF"}
                    </button>

                    <div className="relative">
                        <select
                            value={invoice.status}
                            onChange={handleStatusChange}
                            disabled={updatingStatus}
                            className={`w-full appearance-none rounded-xl border py-2.5 pl-3 pr-9 text-sm font-semibold capitalize outline-none transition focus:border-ink disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${getStatusClass(
                                invoice.status
                            )}`}
                        >
                            <option value="draft">
                                Draft
                            </option>

                            <option value="sent">
                                Sent
                            </option>

                            <option value="pending">
                                Pending
                            </option>

                            <option value="paid">
                                Paid
                            </option>

                            <option value="overdue">
                                Overdue
                            </option>

                            <option value="cancelled">
                                Cancelled
                            </option>
                        </select>

                        <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink"
                        />
                    </div>
                </div>
            </div>

            {/* Invoice Document */}
            <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                <div className="h-1 bg-gradient-to-r from-yellow-dark via-yellow to-yellow-light" />

                <div className="p-5 sm:p-7 md:p-10">
                    {/* Invoice Header */}
                    <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row">
                        <div>
                            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-light text-ink">
                                <FileText size={20} />
                            </div>

                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow-dark">
                                Billing Document
                            </p>

                            <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
                                INVOICE
                            </h1>

                            <p className="mt-2 text-sm font-medium text-muted">
                                {invoice.invoice_number}
                            </p>
                        </div>

                        <div className="rounded-xl bg-cream p-4 text-left md:min-w-44 md:text-right">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                                Issue Date
                            </p>

                            <p className="mt-1 font-semibold text-ink">
                                {invoice.issue_date}
                            </p>

                            {invoice.due_date && (
                                <>
                                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
                                        Due Date
                                    </p>

                                    <p className="mt-1 font-semibold text-ink">
                                        {invoice.due_date}
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Customer & Total */}
                    <div className="grid gap-8 border-b border-border py-8 md:grid-cols-2">
                        <div>
                            <div className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-yellow-light text-ink">
                                    <CreditCard size={16} />
                                </div>

                                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                                    Bill To
                                </p>
                            </div>

                            <h2 className="mt-4 text-base font-semibold text-ink">
                                {invoice.customer?.name}
                            </h2>

                            {invoice.customer?.company_name && (
                                <p className="mt-1 text-sm text-muted">
                                    {invoice.customer.company_name}
                                </p>
                            )}

                            {invoice.customer?.email && (
                                <p className="mt-1 text-sm text-muted">
                                    {invoice.customer.email}
                                </p>
                            )}

                            {invoice.customer?.phone && (
                                <p className="mt-1 text-sm text-muted">
                                    {invoice.customer.phone}
                                </p>
                            )}

                            {invoice.customer?.address && (
                                <p className="mt-3 max-w-sm whitespace-pre-line text-sm leading-6 text-muted">
                                    {invoice.customer.address}
                                </p>
                            )}
                        </div>

                        <div className="rounded-2xl bg-cream p-5 md:text-right">
                            <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                                Invoice Total
                            </p>

                            <p className="mt-2 text-3xl font-bold tracking-tight text-ink">
                                {formatCurrency(
                                    invoice.total_amount
                                )}
                            </p>

                            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold capitalize text-muted">
                                <CheckCircle2
                                    size={13}
                                    className={
                                        invoice.status === "paid"
                                            ? "text-success"
                                            : "text-subtle"
                                    }
                                />
                                {invoice.status}
                            </div>
                        </div>
                    </div>

                    {/* Items */}
                    <div className="overflow-x-auto py-8">
                        <table className="w-full min-w-[600px]">
                            <thead>
                                <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                                    <th className="pb-4">
                                        Description
                                    </th>

                                    <th className="pb-4 text-right">
                                        Qty
                                    </th>

                                    <th className="pb-4 text-right">
                                        Price
                                    </th>

                                    <th className="pb-4 text-right">
                                        Tax
                                    </th>

                                    <th className="pb-4 text-right">
                                        Total
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {invoice.items?.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="border-b border-border last:border-b-0"
                                    >
                                        <td className="py-4 pr-4">
                                            <p className="font-medium text-ink">
                                                {item.description}
                                            </p>
                                        </td>

                                        <td className="py-4 text-right text-sm text-muted">
                                            {item.quantity}
                                        </td>

                                        <td className="py-4 text-right text-sm text-muted">
                                            {formatCurrency(
                                                item.unit_price
                                            )}
                                        </td>

                                        <td className="py-4 text-right text-sm text-muted">
                                            {item.tax_rate}%
                                        </td>

                                        <td className="py-4 text-right font-semibold text-ink">
                                            {formatCurrency(
                                                item.total_amount
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end border-b border-border pb-8">
                        <div className="w-full max-w-sm rounded-2xl bg-cream p-5">
                            <div className="space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted">
                                        Subtotal
                                    </span>

                                    <span className="font-medium text-ink">
                                        {formatCurrency(
                                            invoice.subtotal
                                        )}
                                    </span>
                                </div>

                                <div className="flex justify-between text-sm">
                                    <span className="text-muted">
                                        Tax
                                    </span>

                                    <span className="font-medium text-ink">
                                        {formatCurrency(
                                            invoice.tax_amount
                                        )}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between border-t border-border pt-4">
                                    <span className="text-base font-semibold text-ink">
                                        Total
                                    </span>

                                    <span className="text-xl font-bold text-ink">
                                        {formatCurrency(
                                            invoice.total_amount
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Notes & Terms */}
                    {(invoice.notes || invoice.terms) && (
                        <div className="grid gap-8 pt-8 md:grid-cols-2">
                            {invoice.notes && (
                                <div>
                                    <h3 className="text-sm font-semibold text-ink">
                                        Notes
                                    </h3>

                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">
                                        {invoice.notes}
                                    </p>
                                </div>
                            )}

                            {invoice.terms && (
                                <div>
                                    <h3 className="text-sm font-semibold text-ink">
                                        Terms & Conditions
                                    </h3>

                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">
                                        {invoice.terms}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default InvoiceDetail;