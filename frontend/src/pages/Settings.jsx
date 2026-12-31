import {
    CreditCard,
    Settings as SettingsIcon,
    CheckCircle2,
    ArrowUpRight,
} from "lucide-react";

const Settings = () => {
    return (
        <div className="mx-auto max-w-5xl space-y-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow text-ink shadow-sm">
                        <SettingsIcon size={20} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-ink">
                            Settings
                        </h1>

                        <p className="mt-1 text-sm text-muted">
                            Manage your account and payment settings.
                        </p>
                    </div>
                </div>
            </div>

            {/* Payments Section */}
            <section>
                <div className="mb-5">
                    <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-yellow-dark">
                        Payments
                    </p>

                    <h2 className="text-lg font-semibold text-ink">
                        Payment provider
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-muted">
                        Connect a payment provider to receive payments
                        directly from your customers.
                    </p>
                </div>

                {/* Payment Card */}
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                    {/* Gold accent */}
                    <div className="h-1 bg-yellow" />

                    <div className="p-6 sm:p-7">
                        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                            {/* Provider info */}
                            <div className="flex items-start gap-4">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-yellow shadow-sm">
                                    <CreditCard
                                        size={25}
                                        strokeWidth={2}
                                    />
                                </div>

                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-base font-semibold text-ink">
                                            PayPal
                                        </h3>

                                        <span className="rounded-full border border-border bg-cream px-2.5 py-1 text-[11px] font-semibold text-muted">
                                            Payment Provider
                                        </span>
                                    </div>

                                    <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted">
                                        Accept international payments from
                                        your customers through PayPal.
                                    </p>

                                    {/* Status */}
                                    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-cream px-3 py-1.5">
                                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-border">
                                            <span className="h-1.5 w-1.5 rounded-full bg-subtle" />
                                        </span>

                                        <span className="text-xs font-semibold text-muted">
                                            Not connected
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Action */}
                            <div className="sm:shrink-0">
                                <button
                                    type="button"
                                    className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-dark sm:w-auto"
                                >
                                    Connect PayPal

                                    <ArrowUpRight
                                        size={16}
                                        className="text-yellow transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                    />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Payment Information */}
            <section>
                <div className="rounded-2xl border border-yellow/30 bg-yellow-light/40 p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-yellow text-ink">
                            <CheckCircle2 size={18} />
                        </div>

                        <div>
                            <h3 className="text-sm font-semibold text-ink">
                                How payments work
                            </h3>

                            <p className="mt-1 text-sm leading-6 text-muted">
                                Customers pay through your connected payment
                                provider. Vouchr does not hold your funds.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Settings;