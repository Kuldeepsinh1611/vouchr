import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Trash2, X } from "lucide-react";

/**
 * Reusable full-viewport frosted glass confirmation modal.
 * Portaled to document.body so its blur covers the sidebar, top bar, and entire app shell.
 */
export default function ConfirmModal({
    open,
    title = "Confirm action",
    description = "Are you sure you want to continue? This action cannot be undone.",
    itemName = "",
    confirmLabel = "Delete",
    cancelLabel = "Cancel",
    variant = "danger",
    loading = false,
    onConfirm,
    onCancel,
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape" && !loading) {
                onCancel?.();
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [open, loading, onCancel]);

    if (!open || typeof document === "undefined") return null;

    const isWarning = variant === "warning";
    const Icon = isWarning ? AlertTriangle : Trash2;

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-ink/30 p-4 backdrop-blur-md"
            onClick={(e) => {
                if (e.target === e.currentTarget && !loading) {
                    onCancel?.();
                }
            }}
        >
            <div className="vouchr-shell vouchr-modal-in w-full max-w-[420px] rounded-[28px] p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                    <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${isWarning
                                ? "bg-[#fff1e4] text-[#b45309]"
                                : "bg-[#fdecef] text-[#c81e45]"
                            }`}
                    >
                        <Icon size={21} strokeWidth={2} />
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Close modal"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-muted transition hover:bg-white hover:text-ink disabled:opacity-50 cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="mt-4">
                    <h3
                        id="confirm-modal-title"
                        className="text-lg font-bold tracking-tight text-ink"
                    >
                        {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                        {description}
                    </p>
                    {itemName && (
                        <div className="mt-3 inline-flex max-w-full items-center rounded-xl border border-ink/[0.06] bg-white/75 px-3 py-1.5 text-xs font-semibold text-ink">
                            <span className="truncate">{itemName}</span>
                        </div>
                    )}
                </div>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="vouchr-btn-secondary px-5 py-2.5 text-xs sm:text-sm"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white shadow-md transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer sm:text-sm ${isWarning
                                ? "bg-[#b45309] shadow-[#b45309]/25 hover:bg-[#92400e]"
                                : "bg-[#c81e45] shadow-[#c81e45]/25 hover:bg-[#a61738]"
                            }`}
                    >
                        {loading ? "Please wait..." : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
