import { useEffect, useState } from "react";
import { FileText, Plus } from "lucide-react";
import { getInvoices } from "../../services/api";
import { useNavigate } from "react-router-dom";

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

    if (loading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <p className="text-sm text-muted">
                    Loading invoices...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-ink">
                        Invoices
                    </h1>

                    <p className="mt-1 text-sm text-muted">
                        Create and manage your invoices.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/invoices/create")}
                    className="flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-dark"
                >
                    <Plus size={18} />
                    Create Invoice
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            {invoices.length === 0 ? (
                <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-light">
                        <FileText
                            size={26}
                            className="text-ink"
                        />
                    </div>

                    <h2 className="mt-5 text-lg font-semibold text-ink">
                        No invoices yet
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                        Create your first invoice to start tracking
                        billing and payments.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/invoices/create")}
                        className="mt-6 rounded-xl bg-yellow px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-yellow-dark"
                    >
                        Create Invoice
                    </button>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-border bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px]">
                            <thead>
                                <tr className="border-b border-border bg-cream text-left text-xs font-semibold uppercase tracking-wide text-muted">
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
                                </tr>
                            </thead>

                            <tbody>
                                {invoices.map((invoice) => (
                                    <tr
                                        key={invoice.id}
                                        onClick={() =>
                                            navigate(`/invoices/${invoice.id}`)
                                        }
                                        className="cursor-pointer border-b border-border transition hover:bg-cream last:border-b-0"
                                    >
                                        <td className="px-5 py-4">
                                            <span className="font-semibold text-ink">
                                                {invoice.invoice_number}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div>
                                                <p className="font-medium text-ink">
                                                    {invoice.customer?.name}
                                                </p>

                                                {invoice.customer?.company_name && (
                                                    <p className="mt-0.5 text-xs text-muted">
                                                        {invoice.customer.company_name}
                                                    </p>
                                                )}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-sm text-muted">
                                            {invoice.issue_date}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="rounded-full bg-yellow-light px-3 py-1 text-xs font-semibold capitalize text-ink">
                                                {invoice.status}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-right font-semibold text-ink">
                                            {formatCurrency(
                                                invoice.total_amount
                                            )}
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