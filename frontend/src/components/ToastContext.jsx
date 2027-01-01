import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";

const ToastContext = createContext(null);

const DEFAULT_DURATION = 3000;

const VARIANT_CONFIG = {
    success: {
        title: "Success",
        icon: CheckCircle2,
        badge: "bg-[#e6f7ef] text-[#0f7d52]",
        bar: "#129963",
        border: "border-[#bce7d5]/70",
    },
    error: {
        title: "Something went wrong",
        icon: AlertCircle,
        badge: "bg-[#fdecef] text-[#c81e45]",
        bar: "#e11d48",
        border: "border-[#f5c2cf]/80",
    },
    info: {
        title: "Notice",
        icon: Info,
        badge: "bg-[#f1edfe] text-[#5538a8]",
        bar: "#7c6cf0",
        border: "border-[#d8cffc]/80",
    },
    warning: {
        title: "Heads up",
        icon: TriangleAlert,
        badge: "bg-[#fff1e4] text-[#b45309]",
        bar: "#ea8a2e",
        border: "border-[#fbd5b0]/80",
    },
};

function ToastItem({ toast, onRemove }) {
    const config = VARIANT_CONFIG[toast.type] || VARIANT_CONFIG.info;
    const Icon = config.icon;
    const duration = toast.duration || DEFAULT_DURATION;

    const [paused, setPaused] = useState(false);
    const [closing, setClosing] = useState(false);

    const remainingRef = useRef(duration);
    const startedAtRef = useRef(Date.now());
    const timerRef = useRef(null);
    const closeTimerRef = useRef(null);

    const beginClose = useCallback(() => {
        setClosing(true);
        closeTimerRef.current = window.setTimeout(() => {
            onRemove(toast.id);
        }, 220);
    }, [onRemove, toast.id]);

    const scheduleTimer = useCallback(() => {
        window.clearTimeout(timerRef.current);
        startedAtRef.current = Date.now();
        timerRef.current = window.setTimeout(() => {
            beginClose();
        }, Math.max(remainingRef.current, 0));
    }, [beginClose]);

    useEffect(() => {
        scheduleTimer();
        return () => {
            window.clearTimeout(timerRef.current);
            window.clearTimeout(closeTimerRef.current);
        };
    }, [scheduleTimer]);

    const handleMouseEnter = () => {
        if (closing) return;
        setPaused(true);
        window.clearTimeout(timerRef.current);
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(remainingRef.current - elapsed, 0);
    };

    const handleMouseLeave = () => {
        if (closing) return;
        setPaused(false);
        scheduleTimer();
    };

    const handleManualClose = () => {
        window.clearTimeout(timerRef.current);
        beginClose();
    };

    return (
        <div
            role="status"
            aria-live={toast.type === "error" ? "assertive" : "polite"}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`pointer-events-auto relative w-full overflow-hidden rounded-2xl border bg-white/92 shadow-[0_18px_40px_-14px_rgba(32,26,56,0.22),0_2px_6px_rgba(20,21,26,0.05)] backdrop-blur-xl ${config.border
                } ${closing ? "vouchr-toast-out" : "vouchr-toast-in"}`}
        >
            <div className="flex items-start gap-3 px-4 py-3.5 pr-3">
                <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${config.badge}`}
                >
                    <Icon size={16} strokeWidth={2.2} />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink">
                        {toast.title || config.title}
                    </p>
                    {toast.message && (
                        <p className="mt-0.5 text-xs leading-snug text-muted">
                            {toast.message}
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleManualClose}
                    aria-label="Dismiss notification"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-subtle transition hover:bg-ink/[0.06] hover:text-ink cursor-pointer"
                >
                    <X size={13} />
                </button>
            </div>

            {/* Bottom shrinking progress bar (pauses cleanly on hover) */}
            <div className="h-[3px] w-full bg-ink/[0.05]">
                <div
                    className="vouchr-toast-progress h-full origin-left rounded-r-full"
                    style={{
                        backgroundColor: config.bar,
                        animationDuration: `${duration}ms`,
                        animationPlayState: paused || closing ? "paused" : "running",
                    }}
                />
            </div>
        </div>
    );
}

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const showToast = useCallback(
        ({ type = "info", title = "", message = "", duration = DEFAULT_DURATION }) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            setToasts((prev) => [...prev.slice(-3), { id, type, title, message, duration }]);
            return id;
        },
        []
    );

    const api = useMemo(
        () => ({
            show: showToast,
            success: (message, title = "Success", duration) =>
                showToast({ type: "success", title, message, duration }),
            error: (message, title = "Error", duration = 3800) =>
                showToast({ type: "error", title, message, duration }),
            info: (message, title = "Notice", duration) =>
                showToast({ type: "info", title, message, duration }),
            warning: (message, title = "Heads up", duration) =>
                showToast({ type: "warning", title, message, duration }),
        }),
        [showToast]
    );

    return (
        <ToastContext.Provider value={api}>
            {children}
            {typeof document !== "undefined" &&
                createPortal(
                    <div
                        aria-label="Notifications"
                        className="no-print pointer-events-none fixed bottom-24 right-5 z-[150] flex w-[calc(100vw-2.5rem)] max-w-[340px] flex-col gap-2.5"
                    >
                        {toasts.map((t) => (
                            <ToastItem key={t.id} toast={t} onRemove={removeToast} />
                        ))}
                    </div>,
                    document.body
                )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        return {
            show: () => { },
            success: () => { },
            error: () => { },
            info: () => { },
            warning: () => { },
        };
    }
    return ctx;
}
