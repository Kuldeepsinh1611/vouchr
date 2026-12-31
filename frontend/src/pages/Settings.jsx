import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
    ArrowUpRight,
    Building2,
    Check,
    CheckCircle2,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    LogOut,
    Mail,
    MapPin,
    Phone,
    ReceiptText,
    RefreshCw,
    ShieldCheck,
    Unlink,
    User,
    X,
    Zap,
} from "lucide-react";
import { logout } from "../utils/auth";
import {
    connectPayPal,
    disconnectPayPal,
    disconnectRazorpayAccount,
    getPaymentAccount,
    getRazorpayAccount,
    saveRazorpayAccount,
} from "../services/api";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../components/ToastContext";
import { getAvatarTone, getInitials } from "../utils/format";

function Settings() {
    const { business, user } = useOutletContext() || {};
    const navigate = useNavigate();
    const toast = useToast();

    // PayPal state
    const [paymentAccount, setPaymentAccount] = useState({
        payment_provider: null,
        payment_account_id: null,
        payment_account_status: "disconnected",
    });
    const [loadingPayment, setLoadingPayment] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [showDisconnectModal, setShowDisconnectModal] = useState(false);

    // Razorpay BYOG state
    const [razorpayAccount, setRazorpayAccount] = useState({
        provider: "razorpay",
        auth_type: "api_key",
        mode: "test",
        status: "disconnected",
        key_id_masked: null,
        has_webhook_secret: false,
        webhook_url: null,
        last_verified_at: null,
    });
    const [loadingRazorpay, setLoadingRazorpay] = useState(true);
    const [showRazorpayModal, setShowRazorpayModal] = useState(false);
    const [showDisconnectRazorpayModal, setShowDisconnectRazorpayModal] = useState(false);
    const [razorpaySaving, setRazorpaySaving] = useState(false);
    const [razorpayDisconnecting, setRazorpayDisconnecting] = useState(false);
    const [razorpayError, setRazorpayError] = useState("");
    const [showKeySecret, setShowKeySecret] = useState(false);
    const [showWebhookSecret, setShowWebhookSecret] = useState(false);
    const [copiedWebhook, setCopiedWebhook] = useState(false);
    const [razorpayForm, setRazorpayForm] = useState({
        key_id: "",
        key_secret: "",
        webhook_secret: "",
    });

    const loadPaymentAccounts = async (manual = false) => {
        setLoadingPayment(true);
        setLoadingRazorpay(true);

        const [paypalResult, razorpayResult] = await Promise.allSettled([
            getPaymentAccount(),
            getRazorpayAccount(),
        ]);

        if (paypalResult.status === "fulfilled" && paypalResult.value?.data) {
            setPaymentAccount(paypalResult.value.data);
        } else if (paypalResult.status === "rejected") {
            console.error("Payment account fetch error:", paypalResult.reason);
        }

        if (razorpayResult.status === "fulfilled" && razorpayResult.value?.data) {
            setRazorpayAccount(razorpayResult.value.data);
        } else if (razorpayResult.status === "rejected") {
            console.error("Razorpay account fetch error:", razorpayResult.reason);
        }

        setLoadingPayment(false);
        setLoadingRazorpay(false);

        if (manual) {
            const bothFailed =
                paypalResult.status === "rejected" && razorpayResult.status === "rejected";
            if (bothFailed) {
                toast.error("Could not refresh payment account status.", "Refresh failed");
            } else {
                toast.info("Payment gateway status refreshed.", "Status updated");
            }
        }
    };

    useEffect(() => {
        loadPaymentAccounts();
    }, []);

    // PayPal handlers
    const handleConnectPayPal = async () => {
        try {
            setActionLoading(true);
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
                toast.success(res?.message || "PayPal onboarding started.", "PayPal");
            }
        } catch (err) {
            toast.error(err.message || "Failed to connect PayPal account", "PayPal error");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDisconnectPayPal = async () => {
        try {
            setActionLoading(true);
            const res = await disconnectPayPal();
            if (res?.data) setPaymentAccount(res.data);
            toast.success(res?.message || "PayPal account disconnected.", "PayPal disconnected");
            setShowDisconnectModal(false);
        } catch (err) {
            toast.error(err.message || "Failed to disconnect PayPal account", "Disconnect failed");
        } finally {
            setActionLoading(false);
        }
    };

    // Razorpay handlers
    const openRazorpayModal = () => {
        setRazorpayError("");
        setShowKeySecret(false);
        setShowWebhookSecret(false);
        setRazorpayForm({
            key_id: "",
            key_secret: "",
            webhook_secret: "",
        });
        setShowRazorpayModal(true);
    };

    const closeRazorpayModal = () => {
        if (razorpaySaving) return;
        setShowRazorpayModal(false);
        setRazorpayError("");
    };

    const handleSaveRazorpay = async (event) => {
        event.preventDefault();
        const keyId = razorpayForm.key_id.trim();
        const keySecret = razorpayForm.key_secret.trim();
        const webhookSecret = razorpayForm.webhook_secret.trim();

        if (!keyId || !keySecret) {
            setRazorpayError("Please enter both your Razorpay Key ID and Key Secret.");
            return;
        }

        if (!keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) {
            setRazorpayError("Key ID must start with rzp_test_ or rzp_live_.");
            return;
        }

        try {
            setRazorpaySaving(true);
            setRazorpayError("");
            const payload = {
                key_id: keyId,
                key_secret: keySecret,
                ...(webhookSecret && { webhook_secret: webhookSecret }),
            };
            const res = await saveRazorpayAccount(payload);
            if (res?.data) setRazorpayAccount(res.data);
            toast.success(
                res?.message || "Razorpay keys verified and saved.",
                "Razorpay connected"
            );
            setShowRazorpayModal(false);
        } catch (err) {
            const msg = err.message || "Failed to verify and save Razorpay keys.";
            setRazorpayError(msg);
            toast.error(msg, "Verification failed");
        } finally {
            setRazorpaySaving(false);
        }
    };

    const handleDisconnectRazorpay = async () => {
        try {
            setRazorpayDisconnecting(true);
            const res = await disconnectRazorpayAccount();
            if (res?.data) setRazorpayAccount(res.data);
            toast.success(res?.message || "Razorpay account disconnected.", "Razorpay disconnected");
            setShowDisconnectRazorpayModal(false);
        } catch (err) {
            toast.error(err.message || "Failed to disconnect Razorpay account", "Disconnect failed");
        } finally {
            setRazorpayDisconnecting(false);
        }
    };

    const handleCopyWebhook = async () => {
        const url = razorpayAccount?.webhook_url;
        if (!url) return;
        try {
            await navigator.clipboard.writeText(url);
            setCopiedWebhook(true);
            toast.success("Webhook URL copied to clipboard.", "Copied");
            setTimeout(() => setCopiedWebhook(false), 2000);
        } catch {
            toast.error("Unable to copy URL. Please select and copy it manually.", "Copy failed");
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

    const isRazorpayConnected =
        String(razorpayAccount?.status || "disconnected").toLowerCase() === "connected";
    const razorpayMode = razorpayAccount?.mode === "live" ? "live" : "test";
    const razorpayBadge = isRazorpayConnected
        ? { label: "Connected", bg: "bg-[#e6f7ef]", text: "text-[#0f7d52]", dot: "bg-[#129963]" }
        : { label: "Not connected", bg: "bg-[#f1f2f6]", text: "text-[#525866]", dot: "bg-[#9da2b0]" };

    const isRefreshing = loadingPayment || loadingRazorpay;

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
                        Manage your account, connected payment gateways, and business profile.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => loadPaymentAccounts(true)}
                        disabled={isRefreshing}
                        className="vouchr-btn-secondary py-2 px-4 text-xs"
                    >
                        <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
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

            {/* Account Owner Banner */}
            <div className="vouchr-card vouchr-tint-lavender flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 min-w-0">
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

                <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center sm:gap-3">
                    <div className="rounded-2xl bg-white/65 px-5 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">Currency</p>
                        <p className="mt-0.5 text-sm font-bold text-ink">{business?.currency || "INR"}</p>
                    </div>
                    <div className="rounded-2xl bg-white/65 px-5 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">Prefix</p>
                        <p className="mt-0.5 text-sm font-bold text-ink">{business?.invoice_prefix || "INV"}</p>
                    </div>
                </div>
            </div>

            {/* Payment Gateways Grid (Razorpay BYOG + PayPal) */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {/* Razorpay BYOG Card */}
                <div className="vouchr-card flex flex-col justify-between p-6">
                    <div>
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-4">
                                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#f1ecff] text-[#5538a8] shadow-xs">
                                    <Zap size={24} strokeWidth={1.9} />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-base font-bold text-ink">Razorpay</h3>
                                        <span className="rounded-full bg-[#f4f2f7] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                                            UPI · Cards · NetBanking
                                        </span>
                                        {isRazorpayConnected && (
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${razorpayMode === "live"
                                                        ? "bg-[#e6f7ef] text-[#0f7d52]"
                                                        : "bg-[#fff1e4] text-[#b45309]"
                                                    }`}
                                            >
                                                {razorpayMode === "live" ? "Live Mode" : "Test Mode"}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs leading-relaxed text-muted">
                                        Connect your own Razorpay API keys to receive automated invoice payments directly in your merchant account.
                                    </p>
                                    <div className="mt-3 flex flex-wrap items-center gap-2.5">
                                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${razorpayBadge.bg} ${razorpayBadge.text}`}>
                                            <span className={`h-1.5 w-1.5 rounded-full ${razorpayBadge.dot}`} />
                                            {loadingRazorpay ? "Checking status..." : razorpayBadge.label}
                                        </span>
                                        {isRazorpayConnected && razorpayAccount?.key_id_masked && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#faf8fc] px-2.5 py-1 font-mono text-[11px] font-medium text-muted border border-ink/[0.05]">
                                                <KeyRound size={11} />
                                                {razorpayAccount.key_id_masked}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {isRazorpayConnected ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={openRazorpayModal}
                                            className="vouchr-btn-secondary py-2 px-3.5 text-xs"
                                        >
                                            <KeyRound size={13} />
                                            Update Keys
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowDisconnectRazorpayModal(true)}
                                            disabled={razorpayDisconnecting}
                                            className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecef] px-3.5 py-2 text-xs font-semibold text-[#c81e45] transition hover:bg-[#c81e45] hover:text-white disabled:opacity-60 cursor-pointer"
                                        >
                                            <Unlink size={13} />
                                            Disconnect
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={openRazorpayModal}
                                        className="vouchr-btn-primary py-2.5 px-5 text-xs"
                                    >
                                        Connect Razorpay
                                        <ArrowUpRight size={14} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {isRazorpayConnected && razorpayAccount?.webhook_url && (
                            <div className="mt-4 rounded-2xl border border-ink/[0.06] bg-[#faf8fc]/90 p-3.5">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                        Webhook URL (payment.captured & order.paid)
                                    </p>
                                    <span className="text-[10px] font-medium text-muted">
                                        {razorpayAccount.has_webhook_secret ? "Secret configured" : "No secret set"}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <code className="flex-1 truncate rounded-xl bg-white px-3 py-2 text-[11px] text-ink border border-ink/[0.05]">
                                        {razorpayAccount.webhook_url}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={handleCopyWebhook}
                                        className="vouchr-btn-secondary shrink-0 py-2 px-3 text-xs"
                                        title="Copy webhook URL"
                                    >
                                        {copiedWebhook ? <Check size={13} className="text-[#0f7d52]" /> : <Copy size={13} />}
                                        {copiedWebhook ? "Copied" : "Copy"}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="vouchr-tint-mint mt-5 flex items-start gap-3 rounded-2xl p-4">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/85 text-[#0f7d52] shadow-xs">
                            <Lock size={15} />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-ink">Encrypted & non-custodial</h4>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">
                                Your secret key is encrypted at rest with AES-256-GCM. Customers pay directly through your Razorpay account and invoices auto-mark as Paid.
                            </p>
                        </div>
                    </div>
                </div>

                {/* PayPal Provider Card */}
                <div className="vouchr-card flex flex-col justify-between p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-4">
                            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#eaf3fe] text-[#1d5fbf] shadow-xs">
                                <CreditCard size={24} strokeWidth={1.9} />
                            </div>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-bold text-ink">PayPal</h3>
                                    <span className="rounded-full bg-[#f4f2f7] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                                        International
                                    </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-muted">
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

                    <div className="vouchr-tint-peach mt-5 flex items-start gap-3 rounded-2xl p-4">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/85 text-[#b45309] shadow-xs">
                            <CheckCircle2 size={16} />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-ink">How PayPal payments work</h4>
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

            {/* Portaled Connect / Update Razorpay Keys Modal */}
            {showRazorpayModal &&
                createPortal(
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-[#241f31]/35 p-4 backdrop-blur-md"
                        onClick={closeRazorpayModal}
                    >
                        <div
                            className="vouchr-card relative w-full max-w-lg p-6 sm:p-7 shadow-2xl"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f1ecff] text-[#5538a8]">
                                        <KeyRound size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-ink">
                                            {isRazorpayConnected ? "Update Razorpay Keys" : "Connect Razorpay"}
                                        </h3>
                                        <p className="text-xs text-muted">
                                            Paste your API keys from Razorpay Dashboard → Settings → API Keys.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeRazorpayModal}
                                    disabled={razorpaySaving}
                                    className="rounded-xl p-1.5 text-muted transition hover:bg-ink/[0.06] hover:text-ink cursor-pointer"
                                    aria-label="Close modal"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleSaveRazorpay} className="mt-5 space-y-4">
                                {razorpayError && (
                                    <div className="rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-2.5 text-xs font-medium text-[#c81e45]">
                                        {razorpayError}
                                    </div>
                                )}

                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-ink">
                                        Key ID <span className="text-[#c81e45]">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        placeholder="rzp_test_xxxxxxxxxxxxxx"
                                        value={razorpayForm.key_id}
                                        onChange={(event) =>
                                            setRazorpayForm((prev) => ({
                                                ...prev,
                                                key_id: event.target.value,
                                            }))
                                        }
                                        className="vouchr-input w-full font-mono text-xs"
                                        required
                                    />
                                    <p className="mt-1 text-[11px] text-subtle">
                                        Use <code className="font-mono">rzp_test_...</code> for testing or <code className="font-mono">rzp_live_...</code> for real payments.
                                    </p>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-ink">
                                        Key Secret <span className="text-[#c81e45]">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showKeySecret ? "text" : "password"}
                                            autoComplete="new-password"
                                            placeholder="Enter your Razorpay Key Secret"
                                            value={razorpayForm.key_secret}
                                            onChange={(event) =>
                                                setRazorpayForm((prev) => ({
                                                    ...prev,
                                                    key_secret: event.target.value,
                                                }))
                                            }
                                            className="vouchr-input w-full pr-10 font-mono text-xs"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowKeySecret((prev) => !prev)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
                                            aria-label={showKeySecret ? "Hide key secret" : "Show key secret"}
                                        >
                                            {showKeySecret ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-ink">
                                        Webhook Secret{" "}
                                        <span className="font-normal text-subtle">(Optional)</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showWebhookSecret ? "text" : "password"}
                                            autoComplete="new-password"
                                            placeholder={
                                                razorpayAccount?.has_webhook_secret
                                                    ? "Leave blank to keep existing webhook secret"
                                                    : "Used to verify Razorpay webhook signatures"
                                            }
                                            value={razorpayForm.webhook_secret}
                                            onChange={(event) =>
                                                setRazorpayForm((prev) => ({
                                                    ...prev,
                                                    webhook_secret: event.target.value,
                                                }))
                                            }
                                            className="vouchr-input w-full pr-10 font-mono text-xs"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowWebhookSecret((prev) => !prev)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
                                            aria-label={showWebhookSecret ? "Hide webhook secret" : "Show webhook secret"}
                                        >
                                            {showWebhookSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="rounded-2xl bg-[#faf8fc] border border-ink/[0.05] px-3.5 py-2.5 text-[11px] leading-relaxed text-muted flex items-start gap-2">
                                    <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#0f7d52]" />
                                    <span>
                                        Keys are verified live against Razorpay before saving and encrypted at rest using AES-256-GCM.
                                    </span>
                                </div>

                                <div className="flex items-center justify-end gap-2.5 pt-2">
                                    <button
                                        type="button"
                                        onClick={closeRazorpayModal}
                                        disabled={razorpaySaving}
                                        className="vouchr-btn-secondary py-2 px-4 text-xs"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={razorpaySaving}
                                        className="vouchr-btn-primary py-2 px-5 text-xs disabled:opacity-60"
                                    >
                                        {razorpaySaving
                                            ? "Verifying..."
                                            : isRazorpayConnected
                                                ? "Verify & Update"
                                                : "Verify & Connect"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Disconnect Razorpay Modal */}
            <ConfirmModal
                open={showDisconnectRazorpayModal}
                title="Disconnect Razorpay?"
                description="Your stored API keys will be removed and customers won't be able to pay invoices via Razorpay until you reconnect."
                itemName={
                    razorpayAccount?.key_id_masked
                        ? `Razorpay (${razorpayMode}) · ${razorpayAccount.key_id_masked}`
                        : "Razorpay Payment Gateway"
                }
                confirmLabel="Disconnect"
                variant="warning"
                loading={razorpayDisconnecting}
                onConfirm={handleDisconnectRazorpay}
                onCancel={() => setShowDisconnectRazorpayModal(false)}
            />

            {/* Disconnect PayPal Modal */}
            <ConfirmModal
                open={showDisconnectModal}
                title="Disconnect PayPal?"
                description="Customers won't be able to pay invoices via PayPal until you reconnect your account."
                itemName={
                    paymentAccount?.payment_account_id
                        ? `PayPal ID · ${paymentAccount.payment_account_id}`
                        : "PayPal Payment Provider"
                }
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