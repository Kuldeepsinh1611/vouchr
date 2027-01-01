import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
    ArrowUpRight,
    Box,
    Calendar,
    CircleCheck,
    Clock3,
    FileText,
    IndianRupee,
    Plus,
    RefreshCw,
    TrendingUp,
    Users,
} from "lucide-react";
import {
    getCustomers,
    getDashboardData,
    getInvoices,
    getProducts,
} from "../services/api";
import { MiniBars, RoundedBarChart, Sparkline } from "../components/Charts";
import {
    formatCompactCurrency,
    formatCurrency,
    formatShortDate,
    getAvatarTone,
    getInitials,
    getStatusStyle,
    getTodayLabel,
} from "../utils/format";

function Dashboard() {
    const navigate = useNavigate();
    const { currency = "INR" } = useOutletContext() || {};

    const [dashboardApi, setDashboardApi] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [chartRange, setChartRange] = useState("6m");

    const loadAll = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const [dashRes, invRes, custRes, prodRes] = await Promise.allSettled([
                getDashboardData(),
                getInvoices(),
                getCustomers(),
                getProducts(),
            ]);

            if (dashRes.status === "fulfilled") {
                setDashboardApi(dashRes.value?.data || null);
            }
            if (invRes.status === "fulfilled") {
                setInvoices(invRes.value?.data?.invoices || []);
            }
            if (custRes.status === "fulfilled") {
                setCustomers(custRes.value?.data?.customers || []);
            }
            if (prodRes.status === "fulfilled") {
                setProducts(prodRes.value?.data?.products || []);
            }

            if (dashRes.status === "rejected" && invRes.status === "rejected") {
                setError(
                    dashRes.reason?.message ||
                    invRes.reason?.message ||
                    "Failed to load dashboard data"
                );
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAll();

        const onDataChanged = (e) => {
            const entity = e?.detail?.entity;
            if (!entity || ["dashboard", "invoices", "customers"].includes(entity)) loadAll();
        };
        window.addEventListener("vouchr:data-changed", onDataChanged);
        return () => window.removeEventListener("vouchr:data-changed", onDataChanged);
    }, [loadAll]);

    const metrics = useMemo(() => {
        const apiStats = dashboardApi?.stats;
        const paidInvoices = invoices.filter((i) => i.status === "paid");
        const pendingInvoices = invoices.filter((i) =>
            ["pending", "sent", "overdue"].includes(i.status)
        );
        const overdueInvoices = invoices.filter((i) => i.status === "overdue");

        const totalRevenue =
            apiStats?.totalRevenue ??
            paidInvoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
        const totalBilled = invoices.length
            ? invoices
                .filter((i) => i.status !== "cancelled")
                .reduce((s, i) => s + Number(i.total_amount || 0), 0)
            : Number(totalRevenue || 0);
        const pendingAmount = pendingInvoices.reduce(
            (s, i) => s + Number(i.total_amount || 0),
            0
        );
        const totalInvoicesCount = apiStats?.totalInvoices ?? invoices.length;
        const paidCount = apiStats?.paidInvoices ?? paidInvoices.length;
        const pendingCount = apiStats?.pendingInvoices ?? pendingInvoices.length;
        const collectionRate =
            totalBilled > 0 ? Math.round((totalRevenue / totalBilled) * 100) : 0;

        // Use dedicated backend /dashboard monthlyRevenue when showing 6M and available
        let monthlyBars = [];
        if (chartRange === "6m" && Array.isArray(dashboardApi?.monthlyRevenue) && dashboardApi.monthlyRevenue.length > 0) {
            monthlyBars = dashboardApi.monthlyRevenue.map((item) => ({
                label: new Date(`${item.month}-01T00:00:00`).toLocaleDateString("en-IN", {
                    month: "short",
                }),
                value: Number(item.revenue || 0),
            }));
        } else {
            const now = new Date();
            const monthsCount = chartRange === "6m" ? 6 : 12;
            const monthlyMap = new Map();
            const monthlyKeys = [];
            for (let m = monthsCount - 1; m >= 0; m--) {
                const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                const label = d.toLocaleDateString("en-IN", { month: "short" });
                monthlyMap.set(key, { label, value: 0 });
                monthlyKeys.push(key);
            }
            invoices.forEach((inv) => {
                if (!inv.issue_date || inv.status === "cancelled") return;
                const d = new Date(inv.issue_date);
                if (Number.isNaN(d.getTime())) return;
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                if (monthlyMap.has(key)) {
                    monthlyMap.get(key).value += Number(inv.total_amount || 0);
                }
            });
            monthlyBars = monthlyKeys.map((k) => monthlyMap.get(k));
        }

        const sparkSeries = monthlyBars.map((m) => m.value);

        const stageKeys = ["paid", "pending", "sent", "draft", "overdue"];
        const pipeline = stageKeys.map((status) => {
            const subset = invoices.filter((i) => i.status === status);
            return {
                status,
                ...getStatusStyle(status),
                count: subset.length,
                amount: subset.reduce((s, i) => s + Number(i.total_amount || 0), 0),
            };
        });
        const maxStage = Math.max(...pipeline.map((p) => p.amount), 1);

        const custTotals = new Map();
        invoices.forEach((inv) => {
            if (inv.status === "cancelled") return;
            const cid = inv.customer_id || inv.customer?.id || inv.customer?.name || "unknown";
            const name = inv.customer?.name || "Walk-in client";
            const company = inv.customer?.company_name || "";
            const prev = custTotals.get(cid) || { id: cid, name, company, total: 0, count: 0 };
            prev.total += Number(inv.total_amount || 0);
            prev.count += 1;
            custTotals.set(cid, prev);
        });
        const topCustomers = Array.from(custTotals.values())
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);
        const topCustMax = Math.max(...topCustomers.map((c) => c.total), 1);

        const focusItems = [...invoices]
            .filter((i) => ["overdue", "pending", "sent", "draft"].includes(i.status))
            .slice(0, 4);

        const recentInvoices =
            Array.isArray(dashboardApi?.recentInvoices) && dashboardApi.recentInvoices.length > 0
                ? dashboardApi.recentInvoices
                : invoices.slice(0, 6);

        return {
            totalRevenue,
            totalBilled,
            pendingAmount,
            totalInvoicesCount,
            collectionRate,
            paidCount,
            pendingCount,
            overdueCount: overdueInvoices.length,
            monthlyBars,
            sparkSeries,
            pipeline,
            maxStage,
            topCustomers,
            topCustMax,
            focusItems,
            recentInvoices,
        };
    }, [dashboardApi, invoices, chartRange]);

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="vouchr-card h-52 animate-pulse lg:col-span-5" />
                    <div className="grid grid-cols-2 gap-4 lg:col-span-4">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="vouchr-card h-24 animate-pulse" />
                        ))}
                    </div>
                    <div className="vouchr-card h-52 animate-pulse lg:col-span-3" />
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="vouchr-card h-72 animate-pulse lg:col-span-5" />
                    <div className="vouchr-card h-72 animate-pulse lg:col-span-4" />
                    <div className="vouchr-card h-72 animate-pulse lg:col-span-3" />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-5 vouchr-fade-up">
            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={loadAll}
                        className="inline-flex items-center gap-1.5 font-semibold hover:underline cursor-pointer"
                    >
                        <RefreshCw size={13} />
                        Try again
                    </button>
                </div>
            )}

            {/* Top Bento Row */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Hero Revenue Card (Warm Peach Gradient) */}
                <div className="vouchr-card vouchr-tint-peach vouchr-card-hover flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/80 text-ink shadow-xs">
                                <IndianRupee size={14} />
                            </span>
                            <span>Revenue collected</span>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f7ef] px-2.5 py-1 text-[11px] font-semibold text-[#0f7d52]">
                            <TrendingUp size={12} />
                            {metrics.collectionRate}% rate
                        </span>
                    </div>

                    <div className="mt-4">
                        <div className="text-3xl font-bold tracking-tight text-ink tabular-nums sm:text-[38px]">
                            {formatCurrency(metrics.totalRevenue, currency, 0)}
                        </div>
                        <p className="mt-1 text-xs font-medium text-muted">
                            of {formatCurrency(metrics.totalBilled, currency, 0)} billed across {metrics.totalInvoicesCount} invoice{metrics.totalInvoicesCount !== 1 ? "s" : ""}
                        </p>
                    </div>

                    <div className="mt-4">
                        <Sparkline
                            data={metrics.sparkSeries.length ? metrics.sparkSeries : [0, 1, 2, 1, 3, 4]}
                            color="#14151a"
                            height={52}
                        />
                    </div>
                </div>

                {/* 2x2 Compact Pastel KPI Grid */}
                <div className="grid grid-cols-2 gap-3.5 lg:col-span-4">
                    <button
                        type="button"
                        onClick={() => navigate("/invoices")}
                        className="vouchr-card vouchr-tint-butter vouchr-card-hover flex flex-col justify-between p-4 text-left cursor-pointer"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-muted">Total invoices</span>
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/75 text-[#b45309]">
                                <FileText size={13} />
                            </span>
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-2">
                            <div>
                                <p className="text-lg font-bold tracking-tight text-ink tabular-nums sm:text-xl">
                                    {metrics.totalInvoicesCount}
                                </p>
                                <p className="text-[10px] font-medium text-muted">
                                    {formatCompactCurrency(metrics.totalBilled, currency)} billed
                                </p>
                            </div>
                            <MiniBars data={[3, 5, 4, 7, 5, 8]} color="#b45309" height={24} />
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate("/invoices?status=paid")}
                        className="vouchr-card vouchr-tint-mint vouchr-card-hover flex flex-col justify-between p-4 text-left cursor-pointer"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-muted">Paid</span>
                            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#0f7d52]">
                                {metrics.collectionRate}%
                            </span>
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-2">
                            <div>
                                <p className="text-lg font-bold tracking-tight text-ink tabular-nums sm:text-xl">
                                    {metrics.paidCount}
                                </p>
                                <p className="text-[10px] font-medium text-muted">Settled</p>
                            </div>
                            <MiniBars data={[2, 4, 6, 5, 8, 9]} color="#0f7d52" height={24} />
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate("/invoices?status=pending")}
                        className="vouchr-card vouchr-tint-sky vouchr-card-hover flex flex-col justify-between p-4 text-left cursor-pointer"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-muted">Pending</span>
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/75 text-[#ea8a2e]">
                                <Clock3 size={13} />
                            </span>
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-2">
                            <div>
                                <p className="text-lg font-bold tracking-tight text-ink tabular-nums sm:text-xl">
                                    {metrics.pendingCount}
                                </p>
                                <p className="text-[10px] font-medium text-muted">
                                    {formatCompactCurrency(metrics.pendingAmount, currency)} open
                                </p>
                            </div>
                            <MiniBars data={[5, 3, 6, 4, 7, 5]} color="#1d5fbf" height={24} />
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate("/customers")}
                        className="vouchr-card vouchr-tint-lavender vouchr-card-hover flex flex-col justify-between p-4 text-left cursor-pointer"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-muted">Customers</span>
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/75 text-[#6d28d9]">
                                <Users size={13} />
                            </span>
                        </div>
                        <div className="mt-3 flex items-end justify-between gap-2">
                            <div>
                                <p className="text-lg font-bold tracking-tight text-ink tabular-nums sm:text-xl">
                                    {customers.length}
                                </p>
                                <p className="text-[10px] font-medium text-muted">{products.length} items</p>
                            </div>
                            <MiniBars data={[2, 3, 5, 4, 6, 8]} color="#6d28d9" height={24} />
                        </div>
                    </button>
                </div>

                {/* Focus / Action Queue */}
                <div className="vouchr-card flex flex-col p-5 lg:col-span-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-ink">Focus</h2>
                            <p className="text-[11px] text-subtle">{getTodayLabel()}</p>
                        </div>
                        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f5f3f8] text-muted">
                            <Calendar size={14} />
                        </span>
                    </div>

                    <div className="mt-3.5 flex-1 space-y-2.5">
                        {metrics.focusItems.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-[#f8f6fb] px-4 py-6 text-center">
                                <CircleCheck size={20} className="text-[#0f7d52]" />
                                <p className="mt-2 text-xs font-semibold text-ink">All caught up</p>
                                <p className="mt-0.5 text-[11px] text-muted">Create an invoice to track follow-ups here.</p>
                            </div>
                        ) : (
                            metrics.focusItems.map((inv) => {
                                const st = getStatusStyle(inv.status);
                                return (
                                    <button
                                        key={inv.id}
                                        type="button"
                                        onClick={() => navigate(`/invoices/${inv.id}`)}
                                        className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-ink/[0.04] bg-[#faf8fc] px-3 py-2.5 text-left transition hover:bg-white hover:shadow-xs cursor-pointer"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold text-ink">
                                                {inv.invoice_number} · {inv.customer?.name || "Client"}
                                            </p>
                                            <p className="mt-0.5 text-[10px] text-muted">
                                                {formatCompactCurrency(inv.total_amount, currency)} · {inv.due_date ? `Due ${formatShortDate(inv.due_date)}` : formatShortDate(inv.issue_date)}
                                            </p>
                                        </div>
                                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.bg} ${st.text}`}>
                                            {st.label}
                                        </span>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-ink/[0.05] pt-3">
                        <button
                            type="button"
                            onClick={() => navigate("/invoices/create")}
                            className="flex flex-1 items-center justify-center gap-1 rounded-full bg-ink px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-dark cursor-pointer"
                        >
                            <Plus size={13} /> Invoice
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate("/products")}
                            className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#f3f1f6] px-3 py-2 text-[11px] font-semibold text-ink transition hover:bg-[#e9e6ef] cursor-pointer"
                        >
                            <Box size={13} /> Products
                        </button>
                    </div>
                </div>
            </div>

            {/* Second Bento Row */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="vouchr-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-bold text-ink">Revenue vs period</h2>
                            <p className="text-[11px] text-muted">
                                {chartRange === "6m" ? "Monthly paid revenue (last 6 months)" : "Monthly invoiced total (last 12 months)"}
                            </p>
                        </div>
                        <div className="inline-flex rounded-full bg-[#f4f2f7] p-0.5">
                            {["6m", "12m"].map((r) => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => setChartRange(r)}
                                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${chartRange === r
                                        ? "bg-white text-ink shadow-xs"
                                        : "text-muted hover:text-ink"
                                        }`}
                                >
                                    {r.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-b border-ink/[0.05] pb-4">
                        <div>
                            <p className="text-[10px] font-medium uppercase tracking-wide text-subtle">Collected</p>
                            <p className="text-base font-bold text-ink tabular-nums">{formatCompactCurrency(metrics.totalRevenue, currency)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-medium uppercase tracking-wide text-subtle">Outstanding</p>
                            <p className="text-base font-bold text-ink tabular-nums">{formatCompactCurrency(metrics.pendingAmount, currency)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-medium uppercase tracking-wide text-subtle">Collection rate</p>
                            <p className="text-base font-bold text-[#0f7d52] tabular-nums">{metrics.collectionRate}%</p>
                        </div>
                    </div>

                    <div className="mt-5">
                        <RoundedBarChart
                            data={metrics.monthlyBars}
                            height={165}
                            formatValue={(v) => formatCompactCurrency(v, currency)}
                        />
                    </div>
                </div>

                {/* Soft Blush Pipeline Card */}
                <div className="vouchr-card vouchr-tint-blush flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-ink">Invoice pipeline</h2>
                            <p className="text-[11px] text-muted">Breakdown by status</p>
                        </div>
                        <span className="text-sm font-bold text-ink tabular-nums">
                            {formatCompactCurrency(metrics.totalBilled, currency)}
                        </span>
                    </div>

                    <div className="mt-5 space-y-3.5">
                        {metrics.pipeline.map((stage) => {
                            const widthPct = stage.amount > 0 ? Math.max((stage.amount / metrics.maxStage) * 100, 6) : 0;
                            return (
                                <button
                                    key={stage.status}
                                    type="button"
                                    onClick={() => navigate(`/invoices?status=${stage.status}`)}
                                    className="group block w-full text-left cursor-pointer"
                                >
                                    <div className="mb-1.5 flex items-center justify-between text-xs">
                                        <span className="flex items-center gap-2 font-semibold text-ink">
                                            <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                                            {stage.label}
                                            <span className="font-normal text-muted">· {stage.count}</span>
                                        </span>
                                        <span className="font-bold text-ink tabular-nums">
                                            {formatCompactCurrency(stage.amount, currency)}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/75">
                                        <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{ width: `${widthPct}%`, backgroundColor: stage.bar }}
                                        />
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/65 px-3.5 py-2.5 text-xs">
                        <span className="text-muted">Overdue attention</span>
                        <span className="font-bold text-[#c81e45] tabular-nums">
                            {metrics.overdueCount} invoice{metrics.overdueCount !== 1 ? "s" : ""}
                        </span>
                    </div>
                </div>

                {/* Top Customers */}
                <div className="vouchr-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-ink">Top customers</h2>
                            <p className="text-[11px] text-muted">By billed volume</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate("/customers")}
                            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted transition hover:text-ink cursor-pointer"
                        >
                            View <ArrowUpRight size={13} />
                        </button>
                    </div>

                    <div className="mt-4 flex-1 space-y-3">
                        {metrics.topCustomers.length === 0 ? (
                            <div className="flex h-40 flex-col items-center justify-center rounded-2xl bg-[#f8f6fb] p-4 text-center">
                                <Users size={20} className="text-subtle" />
                                <p className="mt-2 text-xs font-semibold text-ink">No billed clients yet</p>
                                <p className="mt-0.5 text-[11px] text-muted">Top clients will rank here.</p>
                            </div>
                        ) : (
                            metrics.topCustomers.map((cust, i) => {
                                const pct = Math.max((cust.total / metrics.topCustMax) * 100, 10);
                                return (
                                    <div key={`${cust.id}-${i}`} className="flex items-center gap-2.5">
                                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${getAvatarTone(cust.name)}`}>
                                            {getInitials(cust.name)}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="truncate text-xs font-semibold text-ink">{cust.name}</p>
                                                <span className="shrink-0 text-[11px] font-bold text-ink tabular-nums">
                                                    {formatCompactCurrency(cust.total, currency)}
                                                </span>
                                            </div>
                                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.06]">
                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{
                                                        width: `${pct}%`,
                                                        backgroundColor: i === 0 ? "#14151a" : "rgba(20,21,26,0.28)",
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-ink/[0.05] pt-3 text-[11px]">
                        <span className="text-muted">Active catalog</span>
                        <span className="font-semibold text-ink tabular-nums">{products.length} products</span>
                    </div>
                </div>
            </div>

            {/* Recent Invoices Table */}
            <div className="vouchr-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-ink/[0.05] px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="text-sm font-bold text-ink">Recent invoices</h2>
                        <p className="text-[11px] text-muted">Latest billing activity across your account</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate("/invoices")}
                        className="vouchr-btn-secondary py-1.5 px-3.5 text-xs"
                    >
                        View all
                        <ArrowUpRight size={14} />
                    </button>
                </div>

                {metrics.recentInvoices.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3eefe] text-[#5538a8]">
                            <FileText size={22} />
                        </div>
                        <p className="mt-4 text-sm font-semibold text-ink">No invoices yet</p>
                        <p className="mt-1 max-w-xs text-xs text-muted">
                            Create your first invoice to see revenue charts, pipeline stats, and payment tracking come alive.
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate("/invoices/create")}
                            className="vouchr-btn-primary mt-5 text-xs"
                        >
                            <Plus size={14} /> Create first invoice
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px]">
                            <thead>
                                <tr className="border-b border-ink/[0.04] text-left text-[11px] font-semibold uppercase tracking-wide text-subtle">
                                    <th className="px-6 py-3">Invoice</th>
                                    <th className="px-4 py-3">Customer</th>
                                    <th className="px-4 py-3">Issue date</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-6 py-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {metrics.recentInvoices.map((inv) => {
                                    const st = getStatusStyle(inv.status);
                                    return (
                                        <tr
                                            key={inv.id}
                                            onClick={() => navigate(`/invoices/${inv.id}`)}
                                            className="cursor-pointer border-b border-ink/[0.04] transition hover:bg-white/75 last:border-b-0"
                                        >
                                            <td className="px-6 py-3.5 text-sm font-semibold text-ink">
                                                {inv.invoice_number}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2.5">
                                                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${getAvatarTone(inv.customer?.name || "C")}`}>
                                                        {getInitials(inv.customer?.name || "C")}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-xs font-semibold text-ink">{inv.customer?.name || "—"}</p>
                                                        {inv.customer?.company_name && (
                                                            <p className="truncate text-[10px] text-muted">{inv.customer.company_name}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-muted">{formatShortDate(inv.issue_date)}</td>
                                            <td className="px-4 py-3.5">
                                                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${st.bg} ${st.text}`}>
                                                    <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                                                    {st.label}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3.5 text-right text-sm font-bold text-ink tabular-nums">
                                                {formatCurrency(inv.total_amount, currency)}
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

export default Dashboard;