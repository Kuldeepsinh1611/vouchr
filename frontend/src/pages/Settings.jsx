import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
    ArrowUpRight,
    Building2,
    CheckCircle2,
    CreditCard,
    LogOut,
    Mail,
    MapPin,
    Phone,
    ReceiptText,
    RefreshCw,
    ShieldCheck,
    Unlink,
    User,
} from "lucide-react";
import { logout } from "../utils/auth";
import {
    connectPayPal,
    disconnectPayPal,
    getPaymentAccount,
} from "../services/api";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../components/ToastContext";
import { getAvatarTone, getInitials } from "../utils/format";

function Settings() {
    const { business, user } = useOutletContext() || {};
    const navigate = useNavigate();
    const toast = useToast();

    const [paymentAccount, setPaymentAccount] = useState({
        payment_provider: null,
        payment_account_id: null,
        payment_account_status: "disconnected",
    });
    const [loadingPayment, setLoadingPayment] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [showDisconnectModal, setShowDisconnectModal] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadPaymentAccount = async (manual = false) => {
        try {
            setLoadingPayment(true);
            setError("");
            const res = await getPaymentAccount();
            if (res?.data) setPaymentAccount(res.data);
            if (manual) toast.info("Payment account status refreshed.", "Status updated");
        } catch (err) {
            console.error("Payment account fetch error:", err);
            if (manual) toast.error(err.message || "Could not refresh status.", "Refresh failed");
        } finally {
            setLoadingPayment(false);
        }
    };

    useEffect(() => {
        loadPaymentAccount();
    }, []);

    const handleConnectPayPal = async () => {
        try {
            setActionLoading(true);
            setError("");
            setSuccess("");
            const res = await connectPayPal();
            const onboardingUrl = res?.data?.onboarding_url;
            if (res?.data) {
                setPaymentAccount((prev) => ({
                    ...prev,
                    payment_provider: res.data.payment_provider,
                    payment_account_status: res.data.payment_account_status,
                }));
            }
            if (onboardingUrl) {
                toast.info("Redirecting to PayPal onboarding...", "PayPal");
                window.location.href = onboardingUrl;
            } else {
                const msg = res?.message || "PayPal onboarding started.";
                setSuccess(msg);
                toast.success(msg, "PayPal");
            }
        } catch (err) {
            const msg = err.message || "Failed to connect PayPal account";
            setError(msg);
            toast.error(msg, "PayPal error");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDisconnectPayPal = async () => {
        try {
            setActionLoading(true);
            setError("");
            setSuccess("");
            const res = await disconnectPayPal();
            if (res?.data) setPaymentAccount(res.data);
            const msg = res?.message || "PayPal account disconnected.";
            setSuccess(msg);
            toast.success(msg, "PayPal disconnected");
            setShowDisconnectModal(false);
        } catch (err) {
            const msg = err.message || "Failed to disconnect PayPal account";
            setError(msg);
            toast.error(msg, "Disconnect failed");
        } finally {
            setActionLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        toast.info("You have been signed out.", "Signed out");
        navigate("/login");
    };

    const status = String(paymentAccount?.payment_account_status || "disconnected").toLowerCase();
    const isConnected = status === "connected";
    const isPending = status === "pending";

    const statusBadge = isConnected
        ? { label: "Connected", bg: "bg-[#e6f7ef]", text: "text-[#0f7d52]", dot: "bg-[#129963]" }
        : isPending
            ? { label: "Onboarding pending", bg: "bg-[#fff1e4]", text: "text-[#b45309]", dot: "bg-[#ea8a2e]" }
            : { label: "Not connected", bg: "bg-[#f1f2f6]", text: "text-[#525866]", dot: "bg-[#9da2b0]" };

    const details = [
        { label: "Business name", value: business?.business_name || "—", icon: Building2 },
        { label: "Business email", value: business?.email || "—", icon: Mail },
        { label: "Phone", value: business?.phone || "—", icon: Phone },
        {
            label: "Location",
            value: [business?.city, business?.state, business?.country].filter(Boolean).join(", ") || "—",
            icon: MapPin,
        },
        { label: "Tax / GST ID", value: business?.tax_number || "Not configured", icon: ShieldCheck },
        {
            label: "Invoice prefix & currency",
            value: `${business?.invoice_prefix || "INV"} · ${business?.currency || "INR"}`,
            icon: ReceiptText,
        },
    ];

    return (
        <div className="w-full space-y-5 vouchr-fade-up">
            {/* Page Header (Matches Invoices, Products & Customers) */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                        Settings
                    </h2>
                    <p className="text-xs text-muted">
                        Manage your account, PayPal payments, and business profile.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => loadPaymentAccount(true)}
                        disabled={loadingPayment}
                        className="vouchr-btn-secondary py-2 px-4 text-xs"
                    >
                        <RefreshCw size={13} className={loadingPayment ? "animate-spin" : ""} />
                        Refresh status
                    </button>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecef] px-4 py-2 text-xs font-semibold text-[#c81e45] transition hover:bg-[#c81e45] hover:text-white cursor-pointer"
                    >
                        <LogOut size={14} />
                        Sign out
                    </button>
                </div>
            </div>

            {/* {error && (
                <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                    {error}
                </div>
            )}
            {success && (
                <div className="rounded-2xl border border-[#bce7d5] bg-[#e6f7ef] px-4 py-3 text-xs font-medium text-[#0f7d52]">
                    {success}
                </div>
            )} */}

            {/* Top Full-Width Row: Profile + PayPal Payment Provider */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Account Card */}
                <div className="vouchr-card vouchr-tint-lavender flex flex-col justify-between p-6 lg:col-span-5">
                    <div className="flex items-center gap-4">
                        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold shadow-sm ${getAvatarTone(user?.name || "V")}`}>
                            {getInitials(user?.name || "V")}
                        </div>
                        <div className="min-w-0">
                            <span className="inline-block rounded-full bg-white/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#5538a8]">
                                Workspace Owner
                            </span>
                            <h3 className="mt-1 truncate text-lg font-bold text-ink">{user?.name || "Workspace Owner"}</h3>
                            <p className="flex items-center gap-1.5 truncate text-xs text-muted">
                                <User size={12} /> {user?.email || "—"}
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-ink/[0.06] pt-4 text-xs">
                        <div className="rounded-2xl bg-white/65 p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">Currency</p>
                            <p className="mt-0.5 text-sm font-bold text-ink">{business?.currency || "INR"}</p>
                        </div>
                        <div className="rounded-2xl bg-white/65 p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">Prefix</p>
                            <p className="mt-0.5 text-sm font-bold text-ink">{business?.invoice_prefix || "INV"}</p>
                        </div>
                    </div>
                </div>

                {/* PayPal Provider Card */}
                <div className="vouchr-card flex flex-col justify-between p-6 lg:col-span-7">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-4">
                            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#eaf3fe] text-[#1d5fbf] shadow-xs">
                                <CreditCard size={24} strokeWidth={1.9} />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-bold text-ink">PayPal</h3>
                                    <span className="rounded-full bg-[#f4f2f7] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                                        Payment Provider
                                    </span>
                                </div>
                                <p className="mt-1 max-w-lg text-xs leading-relaxed text-muted">
                                    Accept international payments directly from your customers on sent invoices. Vouchr does not hold your funds.
                                </p>
                                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${statusBadge.bg} ${statusBadge.text}`}>
                                        <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                                        {loadingPayment ? "Checking status..." : statusBadge.label}
                                    </span>
                                    {paymentAccount?.payment_account_id && (
                                        <span className="text-[11px] font-medium text-subtle">
                                            ID: {paymentAccount.payment_account_id}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="shrink-0">
                            {isConnected ? (
                                <button
                                    type="button"
                                    onClick={() => setShowDisconnectModal(true)}
                                    disabled={actionLoading}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecef] px-4 py-2 text-xs font-semibold text-[#c81e45] transition hover:bg-[#c81e45] hover:text-white disabled:opacity-60 cursor-pointer"
                                >
                                    <Unlink size={14} />
                                    {actionLoading ? "Disconnecting..." : "Disconnect"}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleConnectPayPal}
                                    disabled={actionLoading}
                                    className="vouchr-btn-primary py-2.5 px-5 text-xs"
                                >
                                    {actionLoading
                                        ? "Starting..."
                                        : isPending
                                            ? "Continue PayPal setup"
                                            : "Connect PayPal"}
                                    {!actionLoading && <ArrowUpRight size={14} />}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="vouchr-tint-mint mt-5 flex items-start gap-3 rounded-2xl p-4">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/85 text-[#0f7d52] shadow-xs">
                            <CheckCircle2 size={16} />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-ink">How payments work</h4>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">
                                Customers pay directly through your connected PayPal account. Once completed, funds settle straight to you.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Full-Width Business Profile Grid */}
            <div className="vouchr-card p-6">
                <h3 className="text-sm font-bold text-ink">Business Profile</h3>
                <p className="mt-0.5 text-xs text-muted">
                    These details automatically appear on your generated invoices and PDFs.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {details.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.label}
                                className="flex items-start gap-3 rounded-2xl border border-ink/[0.05] bg-[#faf8fc]/90 p-4"
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink shadow-xs">
                                    <Icon size={16} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                        {item.label}
                                    </p>
                                    <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                                        {item.value}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {business?.address && (
                    <div className="mt-4 rounded-2xl border border-ink/[0.05] bg-[#faf8fc]/90 p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">Address</p>
                        <p className="mt-1 whitespace-pre-line text-sm text-ink">{business.address}</p>
                    </div>
                )}
            </div>

            <ConfirmModal
                open={showDisconnectModal}
                title="Disconnect PayPal?"
                description="Customers won't be able to pay invoices via PayPal until you reconnect your account."
                itemName={paymentAccount?.payment_account_id ? `PayPal ID · ${paymentAccount.payment_account_id}` : "PayPal Payment Provider"}
                confirmLabel="Disconnect"
                variant="warning"
                loading={actionLoading}
                onConfirm={handleDisconnectPayPal}
                onCancel={() => setShowDisconnectModal(false)}
            />
        </div>
    );
}

export default Settings;