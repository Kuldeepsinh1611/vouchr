import { useEffect, useState } from "react";
import {
    ArrowUpRight,
    FileText,
    Plus,
} from "lucide-react";
import { getInvoices } from "../../services/api";
import { useNavigate } from "react-router-dom";
import Loader from "../../components/Loader";

function Invoices() {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    useEffect(() => {
        const loadInvoices = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getInvoices();

                setInvoices(response.data.invoices || []);
            } catch (error) {
                setError(error.message || "Failed to load invoices");
            } finally {
                setLoading(false);
            }
        };

        loadInvoices();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));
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

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-yellow shadow-sm">
                        <FileText size={21} />
                    </div>

                    <div>
                        <p className="mb-0.5 text-xs font-bold uppercase tracking-[0.16em] text-yellow-dark">
                            Billing
                        </p>

                        <h1 className="text-2xl font-bold tracking-tight text-ink">
                            Invoices
                        </h1>

                        <p className="mt-1 text-sm text-muted">
                            Create and manage your invoices.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/invoices/create")}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-dark"
                >
                    <Plus size={18} className="text-yellow" />
                    Create Invoice
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
                    {error}
                </div>
            )}

            {/* Empty State */}
            {loading ? (
                <Loader fullScreen />
            ) : invoices.length === 0 ? (
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="h-1 bg-gradient-to-r from-yellow-dark via-yellow to-yellow-light" />

                    <div className="px-6 py-16 text-center sm:py-20">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-light text-ink">
                            <FileText size={26} />
                        </div>

                        <h2 className="mt-5 text-lg font-semibold text-ink">
                            No invoices yet
                        </h2>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                            Create your first invoice to start tracking
                            billing and payments.
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                navigate("/invoices/create")
                            }
                            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-dark"
                        >
                            <Plus
                                size={17}
                                className="text-yellow"
                            />
                            Create Invoice
                        </button>
                    </div>
                </div>
            ) : (
                /* Invoice Table */
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-border px-5 py-4">
                        <div>
                            <h2 className="font-semibold text-ink">
                                All Invoices
                            </h2>

                            <p className="mt-1 text-xs text-muted">
                                {invoices.length} invoice
                                {invoices.length !== 1
                                    ? "s"
                                    : ""}
                            </p>
                        </div>

                        <div className="hidden rounded-lg bg-cream px-3 py-1.5 text-xs font-medium text-muted sm:block">
                            Click an invoice to view details
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px]">
                            <thead>
                                <tr className="border-b border-border bg-cream text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                                    <th className="px-5 py-4">
                                        Invoice
                                    </th>

                                    <th className="px-5 py-4">
                                        Customer
                                    </th>

                                    <th className="px-5 py-4">
                                        Issue Date
                                    </th>

                                    <th className="px-5 py-4">
                                        Status
                                    </th>

                                    <th className="px-5 py-4 text-right">
                                        Total
                                    </th>

                                    <th className="w-10 px-5 py-4" />
                                </tr>
                            </thead>

                            <tbody>
                                {invoices.map((invoice) => (
                                    <tr
                                        key={invoice.id}
                                        onClick={() =>
                                            navigate(
                                                `/invoices/${invoice.id}`
                                            )
                                        }
                                        className="group cursor-pointer border-b border-border transition hover:bg-cream/60 last:border-b-0"
                                    >
                                        {/* Invoice */}
                                        <td className="px-5 py-4">
                                            <span className="font-semibold text-ink">
                                                {
                                                    invoice.invoice_number
                                                }
                                            </span>
                                        </td>

                                        {/* Customer */}
                                        <td className="px-5 py-4">
                                            <div>
                                                <p className="font-medium text-ink">
                                                    {
                                                        invoice
                                                            .customer
                                                            ?.name
                                                    }
                                                </p>

                                                {invoice.customer
                                                    ?.company_name && (
                                                        <p className="mt-0.5 text-xs text-muted">
                                                            {
                                                                invoice
                                                                    .customer
                                                                    .company_name
                                                            }
                                                        </p>
                                                    )}
                                            </div>
                                        </td>

                                        {/* Issue Date */}
                                        <td className="px-5 py-4 text-sm text-muted">
                                            {invoice.issue_date}
                                        </td>

                                        {/* Status */}
                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusClass(
                                                    invoice.status
                                                )}`}
                                            >
                                                {invoice.status}
                                            </span>
                                        </td>

                                        {/* Total */}
                                        <td className="px-5 py-4 text-right">
                                            <span className="font-semibold text-ink">
                                                {formatCurrency(
                                                    invoice.total_amount
                                                )}
                                            </span>
                                        </td>

                                        {/* Action */}
                                        <td className="px-5 py-4">
                                            <ArrowUpRight
                                                size={17}
                                                className="text-subtle transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Invoices;