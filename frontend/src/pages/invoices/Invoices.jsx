import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, FileText, Plus, Search } from "lucide-react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { getInvoices } from "../../services/api";
import { AreaComparisonChart, DonutChart } from "../../components/Charts";
import {
    formatCompactCurrency,
    formatCurrency,
    formatShortDate,
    getAvatarTone,
    getInitials,
    getStatusStyle,
    STATUS_STYLES,
} from "../../utils/format";

const FILTER_TABS = ["all", "paid", "pending", "sent", "draft", "overdue", "cancelled"];

function Invoices() {
    const navigate = useNavigate();
    const { currency = "INR" } = useOutletContext() || {};
    const [searchParams, setSearchParams] = useSearchParams();

    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
    const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

    useEffect(() => {
        const q = searchParams.get("q");
        const st = searchParams.get("status");
        if (q !== null) setSearchTerm(q);
        if (st) setStatusFilter(st);
    }, [searchParams]);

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

        const onDataChanged = (e) => {
            const entity = e?.detail?.entity;
            if (!entity || entity === "invoices") loadInvoices();
        };
        window.addEventListener("vouchr:data-changed", onDataChanged);
        return () => window.removeEventListener("vouchr:data-changed", onDataChanged);
    }, []);

    const summary = useMemo(() => {
        const active = invoices.filter((i) => i.status !== "cancelled");
        const totalBilled = active.reduce((s, i) => s + Number(i.total_amount || 0), 0);
        const totalCollected = active
            .filter((i) => i.status === "paid")
            .reduce((s, i) => s + Number(i.total_amount || 0), 0);
        const totalPending = active
            .filter((i) => ["pending", "sent", "overdue"].includes(i.status))
            .reduce((s, i) => s + Number(i.total_amount || 0), 0);
        const totalTax = active.reduce((s, i) => s + Number(i.tax_amount || 0), 0);

        // 6-month area comparison data
        const now = new Date();
        const buckets = new Map();
        const keys = [];
        for (let m = 5; m >= 0; m--) {
            const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
            const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            buckets.set(k, {
                label: d.toLocaleDateString("en-IN", { month: "short" }),
                billed: 0,
                collected: 0,
            });
            keys.push(k);
        }
        active.forEach((inv) => {
            if (!inv.issue_date) return;
            const d = new Date(inv.issue_date);
            if (Number.isNaN(d.getTime())) return;
            const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (buckets.has(k)) {
                buckets.get(k).billed += Number(inv.total_amount || 0);
                if (inv.status === "paid") buckets.get(k).collected += Number(inv.total_amount || 0);
            }
        });

        const segments = ["paid", "pending", "sent", "draft", "overdue", "cancelled"].map((st) => ({
            label: STATUS_STYLES[st].label,
            color: STATUS_STYLES[st].hex,
            value: invoices.filter((i) => i.status === st).length,
        }));

        return {
            totalBilled,
            totalCollected,
            totalPending,
            totalTax,
            areaData: keys.map((k) => buckets.get(k)),
            segments,
        };
    }, [invoices]);

    const filteredInvoices = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return invoices.filter((inv) => {
            const matchStatus = statusFilter === "all" || inv.status === statusFilter;
            const matchQuery =
                !q ||
                String(inv.invoice_number || "").toLowerCase().includes(q) ||
                String(inv.customer?.name || "").toLowerCase().includes(q) ||
                String(inv.customer?.company_name || "").toLowerCase().includes(q);
            return matchStatus && matchQuery;
        });
    }, [invoices, statusFilter, searchTerm]);

    const handleFilterChange = (tab) => {
        setStatusFilter(tab);
        const next = new URLSearchParams(searchParams);
        if (tab === "all") next.delete("status");
        else next.set("status", tab);
        setSearchParams(next, { replace: true });
    };

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid gap-4 lg:grid-cols-12">
                    <div className="vouchr-card h-64 animate-pulse lg:col-span-6" />
                    <div className="grid grid-cols-2 gap-4 lg:col-span-3">
                        {[0, 1, 2, 3].map((i) => <div key={i} className="vouchr-card h-[120px] animate-pulse" />)}
                    </div>
                    <div className="vouchr-card h-64 animate-pulse lg:col-span-3" />
                </div>
                <div className="vouchr-card h-72 animate-pulse" />
            </div>
        );
    }

    return (
        <div className="space-y-5 vouchr-fade-up">
            {/* Page Heading */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                        Invoices & Finance
                    </h2>
                    <p className="text-xs text-muted">
                        Track billed revenue, collected payments, tax totals, and invoice statuses.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => navigate("/invoices/create")}
                    className="vouchr-btn-primary text-xs sm:text-sm"
                >
                    <Plus size={16} />
                    Create Invoice
                </button>
            </div>

            {error && (
                <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                    {error}
                </div>
            )}

            {/* Finance Summary Row (inspired by Starloom Finance) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="vouchr-card p-5 lg:col-span-6">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-ink">Billed vs collected</h3>
                            <p className="text-[11px] text-muted">6-month invoicing flow</p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] font-medium text-muted">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-[#7c6cf0]" /> Billed
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-[#129963]" /> Paid
                            </span>
                        </div>
                    </div>
                    <AreaComparisonChart
                        data={summary.areaData}
                        height={165}
                        formatValue={(v) => formatCompactCurrency(v, currency)}
                    />
                </div>

                {/* 2x2 Metric Tiles */}
                <div className="grid grid-cols-2 gap-3.5 lg:col-span-3">
                    <div className="vouchr-card vouchr-tint-peach flex flex-col justify-between p-4">
                        <span className="text-[11px] font-semibold text-muted">Billed</span>
                        <div className="mt-3">
                            <p className="text-lg font-bold text-ink tabular-nums">{formatCompactCurrency(summary.totalBilled, currency)}</p>
                            <p className="text-[10px] text-muted">{invoices.length} invoices</p>
                        </div>
                    </div>
                    <div className="vouchr-card vouchr-tint-mint flex flex-col justify-between p-4">
                        <span className="text-[11px] font-semibold text-muted">Collected</span>
                        <div className="mt-3">
                            <p className="text-lg font-bold text-[#0f7d52] tabular-nums">{formatCompactCurrency(summary.totalCollected, currency)}</p>
                            <p className="text-[10px] text-muted">Paid in full</p>
                        </div>
                    </div>
                    <div className="vouchr-card vouchr-tint-sky flex flex-col justify-between p-4">
                        <span className="text-[11px] font-semibold text-muted">Pending</span>
                        <div className="mt-3">
                            <p className="text-lg font-bold text-ink tabular-nums">{formatCompactCurrency(summary.totalPending, currency)}</p>
                            <p className="text-[10px] text-muted">Awaiting payment</p>
                        </div>
                    </div>
                    <div className="vouchr-card vouchr-tint-lavender flex flex-col justify-between p-4">
                        <span className="text-[11px] font-semibold text-muted">Total tax</span>
                        <div className="mt-3">
                            <p className="text-lg font-bold text-ink tabular-nums">{formatCompactCurrency(summary.totalTax, currency)}</p>
                            <p className="text-[10px] text-muted">GST / VAT sum</p>
                        </div>
                    </div>
                </div>

                {/* Status Donut Breakdown */}
                <div className="vouchr-card flex flex-col justify-between p-5 lg:col-span-3">
                    <div>
                        <h3 className="text-sm font-bold text-ink">Status mix</h3>
                        <p className="text-[11px] text-muted">Distribution of all invoices</p>
                    </div>
                    <div className="my-2 flex items-center justify-center">
                        <DonutChart
                            segments={summary.segments}
                            size={122}
                            strokeWidth={15}
                            centerLabel="Total"
                            centerValue={String(invoices.length)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                        {summary.segments
                            .filter((seg) => seg.value > 0 || ["paid", "pending", "sent", "draft"].includes(seg.label.toLowerCase()))
                            .map((seg) => (
                                <div key={seg.label} className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-muted">
                                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
                                        {seg.label}
                                    </span>
                                    <span className="font-semibold text-ink tabular-nums">{seg.value}</span>
                                </div>
                            ))}
                    </div>
                </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="vouchr-card overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-ink/[0.05] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {FILTER_TABS.map((tab) => {
                            const count = tab === "all" ? invoices.length : invoices.filter((i) => i.status === tab).length;
                            const active = statusFilter === tab;
                            return (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => handleFilterChange(tab)}
                                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${active
                                        ? "bg-ink text-white shadow-sm"
                                        : "bg-[#f4f2f7] text-muted hover:bg-[#eae6f2] hover:text-ink"
                                        }`}
                                >
                                    {tab} <span className={active ? "text-white/70" : "text-subtle"}>{count}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full lg:w-64">
                        <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Filter by # or customer..."
                            className="vouchr-input rounded-full py-2 pl-9 text-xs"
                        />
                    </div>
                </div>

                {filteredInvoices.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f3eefe] text-[#5538a8]">
                            <FileText size={24} />
                        </div>
                        <h3 className="mt-4 text-base font-bold text-ink">
                            {invoices.length === 0 ? "No invoices yet" : "No matching invoices"}
                        </h3>
                        <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
                            {invoices.length === 0
                                ? "Create your first invoice to start tracking billing and payments."
                                : "Try adjusting your search or status filter."}
                        </p>
                        {invoices.length === 0 && (
                            <button
                                type="button"
                                onClick={() => navigate("/invoices/create")}
                                className="vouchr-btn-primary mt-5 text-xs"
                            >
                                <Plus size={14} /> Create Invoice
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px]">
                            <thead>
                                <tr className="border-b border-ink/[0.04] bg-[#faf8fc]/70 text-left text-[11px] font-semibold uppercase tracking-wide text-subtle">
                                    <th className="px-6 py-3.5">Invoice</th>
                                    <th className="px-4 py-3.5">Customer</th>
                                    <th className="px-4 py-3.5">Issue Date</th>
                                    <th className="px-4 py-3.5">Due Date</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Total</th>
                                    <th className="px-6 py-3.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInvoices.map((invoice) => {
                                    const st = getStatusStyle(invoice.status);
                                    return (
                                        <tr
                                            key={invoice.id}
                                            onClick={() => navigate(`/invoices/${invoice.id}`)}
                                            className="cursor-pointer border-b border-ink/[0.04] transition hover:bg-white/80 last:border-b-0"
                                        >
                                            <td className="px-6 py-4">
                                                <span className="text-sm font-semibold text-ink">
                                                    {invoice.invoice_number}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-2.5">
                                                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${getAvatarTone(invoice.customer?.name || "C")}`}>
                                                        {getInitials(invoice.customer?.name || "C")}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-semibold text-ink">
                                                            {invoice.customer?.name || "—"}
                                                        </p>
                                                        {invoice.customer?.company_name && (
                                                            <p className="text-[10px] text-muted">
                                                                {invoice.customer.company_name}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-xs text-muted">
                                                {formatShortDate(invoice.issue_date)}
                                            </td>
                                            <td className="px-4 py-4 text-xs text-muted">
                                                {formatShortDate(invoice.due_date)}
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${st.bg} ${st.text}`}>
                                                    <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                                                    {st.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-right text-sm font-bold text-ink tabular-nums">
                                                {formatCurrency(invoice.total_amount, currency)}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f2f7] text-muted transition hover:bg-ink hover:text-white">
                                                    <ArrowUpRight size={15} />
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Invoices;