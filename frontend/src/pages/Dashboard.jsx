import { useCallback, useEffect, useState } from "react";

import {
    FileText,
    Clock3,
    CircleCheck,
    IndianRupee,
    ArrowUpRight,
    Plus,
    ArrowRight,
    RefreshCw,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { getDashboardData } from "../services/api";

const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
};

const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const statusStyles = {
    draft: "bg-cream text-muted",
    sent: "bg-yellow-light text-yellow-dark",
    pending: "bg-yellow-light text-yellow-dark",
    paid: "bg-green-50 text-success",
    overdue: "bg-red-50 text-danger",
    cancelled: "bg-gray-100 text-gray-500",
};

function Dashboard() {
    const navigate = useNavigate();

    const [dashboardData, setDashboardData] = useState({
        stats: {
            totalInvoices: 0,
            pendingInvoices: 0,
            paidInvoices: 0,
            totalRevenue: 0,
        },
        monthlyRevenue: [],
        recentInvoices: [],
    });

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboardData = useCallback(async () => {
        try {
            setIsLoading(true);
            setError("");

            const response = await getDashboardData();

            setDashboardData(response.data);
        } catch (err) {
            console.error("Dashboard fetch error:", err);
            setError(err.message || "Failed to load dashboard data");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const { stats, monthlyRevenue, recentInvoices } = dashboardData;

    const statCards = [
        {
            label: "Total Invoices",
            value: stats.totalInvoices,
            description: "All invoices created",
            icon: FileText,
        },
        {
            label: "Pending",
            value: stats.pendingInvoices,
            description: "Awaiting payment",
            icon: Clock3,
        },
        {
            label: "Paid",
            value: stats.paidInvoices,
            description: "Successfully collected",
            icon: CircleCheck,
        },
        {
            label: "Total Revenue",
            value: formatCurrency(stats.totalRevenue),
            description: "From paid invoices",
            icon: IndianRupee,
        },
    ];

    const maxRevenue = Math.max(
        ...monthlyRevenue.map((item) => Number(item.revenue) || 0),
        0
    );

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="mb-1 text-sm font-semibold text-yellow-dark">
                        Overview
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-ink">
                        Dashboard
                    </h1>

                    <p className="mt-1 text-sm text-muted">
                        Keep track of your invoices and payments.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/invoices/create")}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-dark"
                >
                    <Plus size={18} className="text-yellow" />
                    Create Invoice
                </button>
            </div>

            {/* Error state */}
            {error && (
                <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium text-danger">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={fetchDashboardData}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-danger hover:underline"
                    >
                        <RefreshCw size={15} />
                        Try again
                    </button>
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="group rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-border-dark hover:shadow-md"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted">
                                        {stat.label}
                                    </p>

                                    <p className="mt-3 text-3xl font-bold tracking-tight text-ink">
                                        {isLoading ? "—" : stat.value}
                                    </p>

                                    <p className="mt-2 text-xs text-subtle">
                                        {stat.description}
                                    </p>
                                </div>

                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-light text-ink transition group-hover:bg-yellow">
                                    <Icon size={20} strokeWidth={2} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Main dashboard area */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                {/* Revenue overview */}
                <div className="rounded-2xl border border-border bg-white p-6 shadow-sm xl:col-span-2">
                    <div className="mb-6 flex items-center justify-between gap-4">
                        <div>
                            <h2 className="font-semibold text-ink">
                                Revenue overview
                            </h2>

                            <p className="mt-1 text-sm text-muted">
                                Monthly revenue from paid invoices
                            </p>
                        </div>

                        <span className="rounded-lg bg-cream px-3 py-1.5 text-sm font-medium text-muted">
                            Last 6 months
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border bg-cream/40">
                            <p className="text-sm text-muted">
                                Loading revenue data...
                            </p>
                        </div>
                    ) : monthlyRevenue.length === 0 ? (
                        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border bg-cream/40">
                            <div className="text-center">
                                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-light text-ink">
                                    <IndianRupee size={19} />
                                </div>

                                <p className="text-sm font-semibold text-dark">
                                    No revenue data yet
                                </p>

                                <p className="mt-1 text-xs text-subtle">
                                    Your revenue chart will appear here.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-xl border border-border bg-cream/40 px-4 pb-4 pt-6">
                            <div className="mb-4 flex items-center justify-between">
                                <span className="text-xs font-medium text-muted">
                                    Revenue
                                </span>

                                <span className="text-sm font-bold text-ink">
                                    {formatCurrency(
                                        monthlyRevenue.reduce(
                                            (sum, item) =>
                                                sum + Number(item.revenue || 0),
                                            0
                                        )
                                    )}
                                </span>
                            </div>

                            <div className="flex h-44 items-end justify-around gap-3 border-b border-border-dark">
                                {monthlyRevenue.map((item) => {
                                    const revenue = Number(item.revenue) || 0;

                                    const barHeight =
                                        maxRevenue > 0
                                            ? Math.max(
                                                (revenue / maxRevenue) * 100,
                                                revenue > 0 ? 5 : 0
                                            )
                                            : 0;

                                    const monthLabel = new Date(
                                        `${item.month}-01T00:00:00`
                                    ).toLocaleDateString("en-IN", {
                                        month: "short",
                                    });

                                    return (
                                        <div
                                            key={item.month}
                                            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                                            title={`${monthLabel}: ${formatCurrency(revenue)}`}
                                        >
                                            <div className="flex h-full w-full items-end justify-center">
                                                <div
                                                    className="w-full max-w-12 rounded-t-lg bg-yellow transition-all duration-300"
                                                    style={{
                                                        height: `${barHeight}%`,
                                                        minHeight:
                                                            revenue > 0
                                                                ? "5px"
                                                                : "0",
                                                    }}
                                                />
                                            </div>

                                            <span className="text-xs font-medium text-muted">
                                                {monthLabel}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Quick actions */}
                <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
                    <h2 className="font-semibold text-ink">
                        Quick actions
                    </h2>

                    <p className="mt-1 mb-5 text-sm text-muted">
                        Get things done faster.
                    </p>

                    <div className="space-y-2">
                        <button
                            type="button"
                            onClick={() => navigate("/invoices/create")}
                            className="group flex w-full items-center justify-between rounded-xl p-3 text-left transition hover:bg-cream"
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-yellow-light text-ink transition group-hover:bg-yellow">
                                    <Plus size={18} />
                                </div>

                                <span className="text-sm font-semibold text-dark">
                                    Create invoice
                                </span>
                            </div>

                            <ArrowRight
                                size={16}
                                className="text-subtle transition group-hover:translate-x-0.5 group-hover:text-ink"
                            />
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/invoices")}
                            className="group flex w-full items-center justify-between rounded-xl p-3 text-left transition hover:bg-cream"
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cream text-muted transition group-hover:bg-yellow-light group-hover:text-ink">
                                    <FileText size={18} />
                                </div>

                                <span className="text-sm font-semibold text-dark">
                                    View invoices
                                </span>
                            </div>

                            <ArrowRight
                                size={16}
                                className="text-subtle transition group-hover:translate-x-0.5 group-hover:text-ink"
                            />
                        </button>
                    </div>
                </div>
            </div>

            {/* Recent invoices */}
            <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-ink">
                            Recent invoices
                        </h2>

                        <p className="mt-1 text-sm text-muted">
                            Your latest invoices.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate("/invoices")}
                        className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-ink transition hover:text-yellow-dark"
                    >
                        View all
                        <ArrowUpRight size={16} />
                    </button>
                </div>

                {isLoading ? (
                    <div className="px-6 py-16 text-center text-sm text-muted">
                        Loading recent invoices...
                    </div>
                ) : recentInvoices.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-light text-ink">
                            <FileText size={22} />
                        </div>

                        <p className="mt-4 font-semibold text-dark">
                            No invoices yet
                        </p>

                        <p className="mt-1 text-sm text-muted">
                            Create your first invoice to get started.
                        </p>

                        <button
                            type="button"
                            className="mt-4 text-sm font-semibold text-ink underline decoration-yellow decoration-2 underline-offset-4 transition hover:text-yellow-dark"
                        >
                            Create your first invoice
                        </button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left">
                            <thead className="bg-cream/60">
                                <tr className="text-xs font-semibold uppercase tracking-wide text-muted">
                                    <th className="px-6 py-4">
                                        Invoice
                                    </th>

                                    <th className="px-6 py-4">
                                        Customer
                                    </th>

                                    <th className="px-6 py-4">
                                        Date
                                    </th>

                                    <th className="px-6 py-4">
                                        Amount
                                    </th>

                                    <th className="px-6 py-4">
                                        Status
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-border">
                                {recentInvoices.map((invoice) => (
                                    <tr
                                        key={invoice.id}
                                        onClick={() =>
                                            navigate(
                                                `/invoices/${invoice.id}`
                                            )
                                        }
                                        className="group cursor-pointer border-b border-border transition hover:bg-cream/60 last:border-b-0"
                                    >
                                        <td className="px-6 py-4">
                                            <span className="text-sm font-semibold text-ink">
                                                {invoice.invoice_number}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4">
                                            <div className="text-sm font-medium text-dark">
                                                {invoice.customer?.name || "Unknown customer"}
                                            </div>

                                            {invoice.customer?.company_name && (
                                                <div className="mt-0.5 text-xs text-muted">
                                                    {invoice.customer.company_name}
                                                </div>
                                            )}
                                        </td>

                                        <td className="px-6 py-4 text-sm text-muted">
                                            {formatDate(invoice.issue_date)}
                                        </td>

                                        <td className="px-6 py-4 text-sm font-semibold text-ink">
                                            {formatCurrency(invoice.total_amount)}
                                        </td>

                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[invoice.status] ||
                                                    "bg-cream text-muted"
                                                    }`}
                                            >
                                                {invoice.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Dashboard;