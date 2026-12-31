import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
    CheckCircle2,
    CreditCard,
    Lock,
    Printer,
    ShieldCheck,
} from "lucide-react";
import {
    createPublicRazorpayOrder,
    getPublicInvoice,
    verifyPublicRazorpayPayment,
} from "../services/api";
import Loader from "../components/Loader";
import { useToast } from "../components/ToastContext";
import { formatCurrency, formatShortDate, getStatusStyle } from "../utils/format";

const loadRazorpayScript = () =>
    new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

function PayInvoice() {
    const { token } = useParams();
    const toast = useToast();

    const [invoice, setInvoice] = useState(null);
    const [paymentOptions, setPaymentOptions] = useState({
        razorpay_enabled: false,
        mode: null,
    });
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState("");

    const fetchInvoice = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getPublicInvoice(token);
            setInvoice(res?.data?.invoice || null);
            setPaymentOptions(res?.data?.payment_options || { razorpay_enabled: false, mode: null });
        } catch (err) {
            setError(err.message || "Invoice link is invalid or unavailable");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInvoice();
    }, [token]);

    const handlePayNow = async () => {
        try {
            setPaying(true);
            setError("");

            const sdkLoaded = await loadRazorpayScript();
            if (!sdkLoaded) {
                throw new Error("Could not load Razorpay Checkout. Check your internet connection.");
            }

            const orderRes = await createPublicRazorpayOrder(token);
            const order = orderRes.data;

            const rzp = new window.Razorpay({
                key: order.key_id,
                amount: order.amount,
                currency: order.currency,
                name: order.business_name,
                description: `Invoice ${order.invoice_number}`,
                order_id: order.order_id,
                prefill: {
                    name: order.customer?.name || "",
                    email: order.customer?.email || "",
                    contact: order.customer?.contact || "",
                },
                theme: {
                    color: "#14151a",
                },
                handler: async (response) => {
                    try {
                        setPaying(true);
                        const verifyRes = await verifyPublicRazorpayPayment(token, {
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        });
                        const captured = verifyRes?.data?.payment;
                        setInvoice((prev) => ({
                            ...prev,
                            status: "paid",
                            payments: captured ? [captured, ...(prev?.payments || [])] : prev?.payments || [],
                        }));
                        toast.success(
                            `Payment received for ${order.invoice_number}.`,
                            "Payment successful"
                        );
                    } catch (verifyErr) {
                        const msg = verifyErr.message || "Payment verification failed";
                        setError(msg);
                        toast.error(msg, "Verification failed");
                    } finally {
                        setPaying(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        setPaying(false);
                    },
                },
            });

            rzp.on("payment.failed", (resp) => {
                const msg = resp?.error?.description || "Payment was declined. Please try again.";
                setError(msg);
                toast.error(msg, "Payment failed");
                setPaying(false);
            });

            rzp.open();
        } catch (err) {
            const msg = err.message || "Could not start checkout";
            setError(msg);
            toast.error(msg, "Checkout error");
            setPaying(false);
        }
    };

    if (loading) {
        return <Loader fullScreen />;
    }

    if (!invoice) {
        return (
            <div className="vouchr-aurora-bg flex min-h-screen items-center justify-center p-4">
                <div className="vouchr-shell vouchr-fade-up w-full max-w-md rounded-[28px] p-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-ink shadow-md">
                        <img src="/vouchr-logo.svg" alt="Vouchr" className="h-8 w-8 object-contain" />
                    </div>
                    <h1 className="text-xl font-bold text-ink">Invoice unavailable</h1>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                        {error || "This invoice link may have expired or been removed."}
                    </p>
                </div>
            </div>
        );
    }

    const currency = invoice.business?.currency || "INR";
    const statusStyle = getStatusStyle(invoice.status);
    const isPaid = invoice.status === "paid";
    const isCancelled = invoice.status === "cancelled";
    const latestPayment = invoice.payments?.[0] || null;

    return (
        <div className="vouchr-aurora-bg min-h-screen px-4 py-8 sm:px-6 lg:py-10">
            <div className="mx-auto max-w-3xl space-y-5 vouchr-fade-up">
                {/* Top Minimal Brand Bar */}
                <div className="no-print flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-ink shadow-sm">
                            <img src="/vouchr-logo.svg" alt="Vouchr" className="h-6 w-6 object-contain" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-ink">{invoice.business?.business_name || "Vouchr"}</p>
                            <p className="text-[10px] font-medium text-muted">Secure invoice payment</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {paymentOptions.mode === "test" && !isPaid && (
                            <span className="rounded-full bg-[#fff1e4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#b45309]">
                                Test Mode
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="vouchr-btn-secondary py-1.5 px-3.5 text-xs"
                        >
                            <Printer size={13} /> Print
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="no-print rounded-2xl border border-[#f5c2cf] bg-[#fdecef] px-4 py-3 text-xs font-medium text-[#c81e45]">
                        {error}
                    </div>
                )}

                {/* Paid Confirmation Banner */}
                {isPaid && (
                    <div className="vouchr-card vouchr-tint-mint flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-[#0f7d52] shadow-xs">
                                <CheckCircle2 size={22} />
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-ink">Payment received</h2>
                                <p className="text-xs text-muted">
                                    {latestPayment
                                        ? `${latestPayment.transaction_id} · ${(latestPayment.method || "online").toUpperCase()} · ${formatShortDate(latestPayment.paid_at)}`
                                        : "This invoice has been settled in full."}
                                </p>
                            </div>
                        </div>
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-[#0f7d52]">
                            Paid in full
                        </span>
                    </div>
                )}

                {/* Invoice Sheet */}
                <div className="vouchr-card print-sheet overflow-hidden p-6 sm:p-9">
                    <div className="flex flex-col justify-between gap-6 border-b border-ink/[0.06] pb-7 sm:flex-row">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                                Invoice {invoice.invoice_number}
                            </h1>
                            <p className="mt-1 text-xs text-muted">
                                From <span className="font-semibold text-ink">{invoice.business?.business_name}</span>
                                {invoice.business?.tax_number ? ` · Tax ID: ${invoice.business.tax_number}` : ""}
                            </p>
                            {invoice.business?.email && (
                                <p className="mt-0.5 text-xs text-subtle">{invoice.business.email}</p>
                            )}
                        </div>

                        <div className="text-left sm:text-right">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                                {statusStyle.label}
                            </span>
                            <div className="mt-3 space-y-1 text-xs text-muted">
                                <p>Issued: <span className="font-semibold text-ink">{formatShortDate(invoice.issue_date)}</span></p>
                                {invoice.due_date && (
                                    <p>Due: <span className="font-semibold text-ink">{formatShortDate(invoice.due_date)}</span></p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Bill To & Amount Hero */}
                    <div className="grid gap-5 border-b border-ink/[0.06] py-6 sm:grid-cols-2">
                        <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-subtle">Billed To</p>
                            <p className="mt-2 text-sm font-bold text-ink">{invoice.customer?.name}</p>
                            {invoice.customer?.company_name && (
                                <p className="text-xs text-muted">{invoice.customer.company_name}</p>
                            )}
                            {invoice.customer?.email && (
                                <p className="mt-1 text-xs text-muted">{invoice.customer.email}</p>
                            )}
                        </div>

                        <div className={`flex flex-col justify-center rounded-2xl p-5 sm:items-end sm:text-right ${isPaid ? "vouchr-tint-mint" : "vouchr-tint-peach"}`}>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                                {isPaid ? "Total Paid" : "Amount Due"}
                            </p>
                            <p className="mt-1 text-3xl font-bold tracking-tight text-ink tabular-nums">
                                {formatCurrency(invoice.total_amount, currency)}
                            </p>
                        </div>
                    </div>

                    {/* Items */}
                    <div className="overflow-x-auto py-6">
                        <table className="w-full min-w-[480px]">
                            <thead>
                                <tr className="border-b border-ink/[0.06] text-left text-[10px] font-semibold uppercase tracking-wide text-subtle">
                                    <th className="pb-3">Description</th>
                                    <th className="pb-3 text-right">Qty</th>
                                    <th className="pb-3 text-right">Price</th>
                                    <th className="pb-3 text-right">Tax</th>
                                    <th className="pb-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoice.items?.map((item) => (
                                    <tr key={item.id} className="border-b border-ink/[0.04] last:border-b-0">
                                        <td className="py-3.5 text-sm font-semibold text-ink">{item.description}</td>
                                        <td className="py-3.5 text-right text-xs text-muted tabular-nums">{item.quantity}</td>
                                        <td className="py-3.5 text-right text-xs text-muted tabular-nums">{formatCurrency(item.unit_price, currency)}</td>
                                        <td className="py-3.5 text-right text-xs text-muted tabular-nums">{item.tax_rate}%</td>
                                        <td className="py-3.5 text-right text-sm font-bold text-ink tabular-nums">{formatCurrency(item.total_amount, currency)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Summary */}
                    <div className="flex justify-end border-t border-ink/[0.06] pt-5">
                        <div className="w-full max-w-xs space-y-2 text-sm">
                            <div className="flex justify-between text-xs">
                                <span className="text-muted">Subtotal</span>
                                <span className="font-semibold text-ink tabular-nums">{formatCurrency(invoice.subtotal, currency)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-muted">Tax</span>
                                <span className="font-semibold text-ink tabular-nums">{formatCurrency(invoice.tax_amount, currency)}</span>
                            </div>
                            <div className="flex items-baseline justify-between border-t border-ink/[0.08] pt-3">
                                <span className="font-bold text-ink">Total</span>
                                <span className="text-xl font-bold text-ink tabular-nums">{formatCurrency(invoice.total_amount, currency)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Automated Razorpay Checkout Action */}
                    {!isPaid && !isCancelled && (
                        <div className="no-print mt-7 rounded-2xl border border-ink/[0.06] bg-[#faf8fc] p-5">
                            {paymentOptions.razorpay_enabled ? (
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1d5fbf] shadow-xs">
                                            <CreditCard size={19} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-ink">Pay securely online</p>
                                            <p className="mt-0.5 text-xs text-muted">
                                                UPI, GPay, PhonePe, Cards &amp; NetBanking via Razorpay. Funds go straight to {invoice.business?.business_name}.
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handlePayNow}
                                        disabled={paying}
                                        className="vouchr-btn-primary shrink-0 px-6 py-3 text-sm"
                                    >
                                        <Lock size={14} />
                                        {paying ? "Opening checkout..." : `Pay ${formatCurrency(invoice.total_amount, currency, 0)}`}
                                    </button>
                                </div>
                            ) : (
                                <p className="text-center text-xs text-muted">
                                    Online payments are not enabled yet by {invoice.business?.business_name}. Please contact them directly for payment instructions.
                                </p>
                            )}
                        </div>
                    )}

                    {(invoice.notes || invoice.terms) && (
                        <div className="mt-7 grid gap-5 border-t border-ink/[0.06] pt-5 sm:grid-cols-2">
                            {invoice.notes && (
                                <div>
                                    <h4 className="text-[10px] font-bold uppercase tracking-wide text-subtle">Notes</h4>
                                    <p className="mt-1.5 whitespace-pre-line text-xs text-muted">{invoice.notes}</p>
                                </div>
                            )}
                            {invoice.terms && (
                                <div>
                                    <h4 className="text-[10px] font-bold uppercase tracking-wide text-subtle">Terms &amp; Conditions</h4>
                                    <p className="mt-1.5 whitespace-pre-line text-xs text-muted">{invoice.terms}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Trust Footer */}
                <div className="no-print flex items-center justify-center gap-1.5 text-[11px] text-subtle">
                    <ShieldCheck size={13} />
                    <span>Payments are processed directly by the merchant's Razorpay account · Powered by Vouchr</span>
                </div>
            </div>
        </div>
    );
}

export default PayInvoice;