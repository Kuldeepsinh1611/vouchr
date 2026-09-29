import { useEffect, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getInvoiceById,
    updateInvoiceStatus,
} from "../../services/api";

function InvoiceDetail() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingStatus, setUpdatingStatus] = useState(false);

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

    if (loading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <p className="text-sm text-muted">
                    Loading invoice...
                </p>
            </div>
        );
    }

    if (error || !invoice) {
        return (
            <div className="space-y-4">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"
                >
                    <ArrowLeft size={17} />
                    Back to invoices
                </button>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-danger">
                    {error || "Invoice not found"}
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={() => navigate("/invoices")}
                    className="flex items-center gap-2 text-sm font-medium text-muted transition hover:text-ink"
                >
                    <ArrowLeft size={18} />
                    Back to invoices
                </button>

                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate(`/invoices/${invoice.id}/edit`)}
                        className="rounded-xl mr-2 border border-border bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-border-dark hover:bg-cream"
                    >
                        Edit Invoice
                    </button>

                    <div className="relative">
                        <select
                            value={invoice.status}
                            onChange={handleStatusChange}
                            disabled={updatingStatus}
                            className="appearance-none rounded-xl border border-border bg-yellow-light py-2 pl-3 pr-9 text-xs font-semibold capitalize text-ink outline-none transition hover:border-border-dark focus:border-ink disabled:cursor-not-allowed disabled:opacity-60"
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

            <div className="rounded-2xl border border-border bg-white p-6 shadow-sm md:p-10">
                <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row">
                    <div>
                        <h1 className="text-3xl font-bold text-ink">
                            INVOICE
                        </h1>

                        <p className="mt-2 text-sm font-medium text-muted">
                            {invoice.invoice_number}
                        </p>
                    </div>

                    <div className="text-left md:text-right">
                        <p className="text-sm text-muted">
                            Issue Date
                        </p>

                        <p className="mt-1 font-medium text-ink">
                            {invoice.issue_date}
                        </p>

                        {invoice.due_date && (
                            <>
                                <p className="mt-4 text-sm text-muted">
                                    Due Date
                                </p>

                                <p className="mt-1 font-medium text-ink">
                                    {invoice.due_date}
                                </p>
                            </>
                        )}
                    </div>
                </div>

                <div className="grid gap-8 border-b border-border py-8 md:grid-cols-2">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                            Bill To
                        </p>

                        <h2 className="mt-3 text-base font-semibold text-ink">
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
                            <p className="mt-3 max-w-sm whitespace-pre-line text-sm text-muted">
                                {invoice.customer.address}
                            </p>
                        )}
                    </div>

                    <div className="md:text-right">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                            Invoice Total
                        </p>

                        <p className="mt-3 text-3xl font-bold text-ink">
                            {formatCurrency(
                                invoice.total_amount
                            )}
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto py-8">
                    <table className="w-full min-w-[600px]">
                        <thead>
                            <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-muted">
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
                                    <td className="py-4">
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

                                    <td className="py-4 text-right font-medium text-ink">
                                        {formatCurrency(
                                            item.total_amount
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex justify-end border-b border-border pb-8">
                    <div className="w-full max-w-sm space-y-3">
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

                        <div className="flex justify-between border-t border-border pt-4">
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
    );
}

export default InvoiceDetail;