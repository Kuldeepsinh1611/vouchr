import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, FileText, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { Sparkline } from "./Charts";

const LIQUID_ROWS = 14;

/**
 * Generates smooth row-to-row sinusoidal wave offsets (0..1) so neighbouring
 * slices bend together like liquid instead of breaking apart.
 */
function generateRowOffsets() {
    const a = Math.random() * Math.PI * 2;
    const b = Math.random() * Math.PI * 2;
    const raw = Array.from(
        { length: LIQUID_ROWS },
        (_, i) => 0.65 * Math.sin(a + i * 0.62) + 0.35 * Math.sin(b + i * 1.45)
    );
    const lo = Math.min(...raw);
    const hi = Math.max(...raw);
    return raw.map((v) => (hi === lo ? 0.5 : (v - lo) / (hi - lo)));
}

/**
 * Continuously breathing SVG liquid divider between the pastel brand side and form side.
 */
function LiquidEdge({ flip = false }) {
    const [phase, setPhase] = useState(0);
    const rafRef = useRef(null);

    useEffect(() => {
        let start = performance.now();
        const tick = (now) => {
            setPhase((now - start) / 1000);
            rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafRef.current);
    }, []);

    const buildPath = (amp1, amp2, speed, baseOffset, shift) => {
        const steps = 36;
        const pts = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const y = t * 100;
            const wave =
                Math.sin(t * Math.PI * 2.2 + phase * speed + shift) * amp1 +
                Math.sin(t * Math.PI * 4.1 - phase * (speed * 0.72) + shift * 1.3) * amp2;
            const x = baseOffset + wave;
            pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
        }
        return flip
            ? `M 0,0 L ${pts.map((p) => p.replace(",", " ")).join(" L ")} L 0,100 Z`
            : `M 100,0 L ${pts.map((p) => p.replace(",", " ")).join(" L ")} L 100,100 Z`;
    };

    return (
        <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={`pointer-events-none hidden w-20 shrink-0 self-stretch lg:block ${flip ? "order-2 -mr-px" : "order-2 -ml-px"
                }`}
            style={{
                background: flip
                    ? "linear-gradient(145deg, rgba(254,239,226,0.88) 0%, rgba(246,232,250,0.82) 50%, rgba(229,238,254,0.88) 100%)"
                    : "linear-gradient(145deg, rgba(254,239,226,0.88) 0%, rgba(246,232,250,0.82) 50%, rgba(229,238,254,0.88) 100%)",
            }}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={flip ? "liqBackFlip" : "liqBack"} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
                    <stop offset="50%" stopColor="rgba(232,218,254,0.68)" />
                    <stop offset="100%" stopColor="rgba(254,228,208,0.62)" />
                </linearGradient>
            </defs>
            <path d={buildPath(12, 5, 1.1, flip ? 46 : 54, 0.4)} fill={`url(#${flip ? "liqBackFlip" : "liqBack"})`} />
            <path d={buildPath(9, 4, 0.85, flip ? 34 : 66, 1.9)} fill="rgba(255,255,255,0.92)" />
        </svg>
    );
}

export default function AuthShell({ mode = "login", children }) {
    const navigate = useNavigate();
    const isRegister = mode === "register";

    const [sweeping, setSweeping] = useState(false);
    const [sweepDir, setSweepDir] = useState("right");
    const [rowDelays, setRowDelays] = useState(() => generateRowOffsets());

    const handleSwitch = (targetMode) => {
        if (targetMode === mode || sweeping) return;
        setRowDelays(generateRowOffsets());
        setSweepDir(targetMode === "register" ? "right" : "left");
        setSweeping(true);

        window.setTimeout(() => {
            navigate(targetMode === "register" ? "/register" : "/login");
        }, 460);

        window.setTimeout(() => {
            setSweeping(false);
        }, 980);
    };

    return (
        <div className="vouchr-aurora-bg relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-6 lg:p-10">
            {/* Soft floating background aura orbs */}
            <div className="pointer-events-none fixed -left-24 -top-24 h-80 w-80 rounded-full bg-[#ffd9be]/45 blur-3xl" />
            <div className="pointer-events-none fixed -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#d8ccfe]/55 blur-3xl" />
            <div className="pointer-events-none fixed right-1/4 top-10 h-64 w-64 rounded-full bg-[#f8cee6]/40 blur-3xl" />

            <div className="vouchr-shell relative flex min-h-[640px] w-full max-w-[1060px] flex-col overflow-hidden rounded-[32px] lg:flex-row">
                {/* Liquid wave sweep overlay when transitioning between Login & Register */}
                {sweeping && (
                    <div className="pointer-events-none absolute inset-0 z-50 flex flex-col">
                        {rowDelays.map((offset, idx) => (
                            <div
                                key={idx}
                                className="flex-1"
                                style={{
                                    background:
                                        idx % 2 === 0
                                            ? "linear-gradient(90deg, #f8e9f4 0%, #ede7fd 50%, #feebd9 100%)"
                                            : "linear-gradient(90deg, #fdf1e6 0%, #f5e6f8 50%, #e6eefa 100%)",
                                    transformOrigin: sweepDir === "right" ? "left center" : "right center",
                                    animation: `vouchrLiquidSweep 920ms cubic-bezier(0.65, 0, 0.35, 1) ${Math.round(offset * 140)}ms both`,
                                }}
                            />
                        ))}
                    </div>
                )}

                {/* Pastel Visual & Floating Dashboard Preview Panel */}
                <div
                    className={`relative flex flex-1 flex-col justify-between overflow-hidden p-8 sm:p-10 lg:w-[50%] ${isRegister ? "lg:order-3" : "lg:order-1"
                        }`}
                    style={{
                        background:
                            "linear-gradient(145deg, rgba(254,239,226,0.88) 0%, rgba(246,232,250,0.82) 48%, rgba(229,238,254,0.88) 100%)",
                    }}
                >
                    {/* Top Brand */}
                    <div className="relative z-10 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-ink shadow-md">
                                <img src="/vouchr-logo.svg" alt="Vouchr" className="h-7 w-7 object-contain" />
                            </div>
                            <div>
                                <span className="block text-lg font-bold tracking-tight text-ink">Vouchr</span>
                                <span className="block text-[11px] font-medium text-muted">Billing workspace</span>
                            </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur-md">
                            <Sparkles className="h-3.5 w-3.5 text-[#7c6cf0]" />
                            Simple & fast
                        </span>
                    </div>

                    {/* Center floating mini dashboard card illustration */}
                    <div className="relative z-10 my-8 hidden flex-col items-center justify-center sm:flex">
                        <div className="vouchr-float relative w-full max-w-[360px] rounded-[24px] border border-white/90 bg-white/80 p-5 shadow-[0_24px_48px_-18px_rgba(48,36,80,0.18)] backdrop-blur-xl">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-medium text-muted">Collected this month</p>
                                    <p className="mt-1 text-3xl font-bold tracking-tight text-ink tabular-nums">₹4,82,400</p>
                                </div>
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f7ef] px-2.5 py-1 text-[11px] font-semibold text-[#0f7d52]">
                                    <TrendingUp className="h-3 w-3" />
                                    +18.4%
                                </span>
                            </div>
                            <div className="mt-3">
                                <Sparkline data={[28, 36, 33, 48, 45, 62, 59, 78, 74, 92]} color="#14151a" height={54} />
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2.5">
                                <div className="rounded-2xl bg-[#fdf3e8] p-3">
                                    <p className="text-[10px] font-medium text-muted">Invoices sent</p>
                                    <p className="mt-0.5 text-base font-bold text-ink tabular-nums">42</p>
                                </div>
                                <div className="rounded-2xl bg-[#f3eefe] p-3">
                                    <p className="text-[10px] font-medium text-muted">Paid on time</p>
                                    <p className="mt-0.5 text-base font-bold text-ink tabular-nums">94%</p>
                                </div>
                            </div>
                        </div>

                        {/* Floating mini invoice toast */}
                        <div className="vouchr-float-delayed -mt-4 ml-auto mr-2 flex items-center gap-3 rounded-2xl border border-white/95 bg-white/90 px-3.5 py-2.5 shadow-[0_14px_30px_-10px_rgba(48,36,80,0.16)] backdrop-blur-md">
                            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e6f7ef] text-[#0f7d52]">
                                <CheckCircle2 className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-ink">INV-0048 marked paid</p>
                                <p className="text-[10px] text-muted">₹42,500 · Just now</p>
                            </div>
                            <ArrowUpRight className="ml-1 h-3.5 w-3.5 text-subtle" />
                        </div>
                    </div>

                    {/* Headline & Footer Highlights */}
                    <div className="relative z-10">
                        <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-ink sm:text-[34px]">
                            {isRegister ? (
                                <>
                                    Less paperwork.
                                    <br />
                                    More calm revenue.
                                </>
                            ) : (
                                <>
                                    Your business,
                                    <br />
                                    beautifully organized.
                                </>
                            )}
                        </h1>
                        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                            Create invoices, manage customers and products, and monitor every payment from one quiet glassmorphic workspace.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-ink/80">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5 backdrop-blur-sm">
                                <FileText className="h-3.5 w-3.5 text-[#5b4ce2]" /> GST-ready invoices
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5 backdrop-blur-sm">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0f7d52]" /> Secure workspace
                            </span>
                        </div>
                    </div>

                    {/* Soft decorative blobs */}
                    <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/40 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-16 -left-12 h-52 w-52 rounded-full bg-[#e3d7fe]/50 blur-2xl" />
                </div>

                {/* Breathing liquid wave divider */}
                <LiquidEdge flip={isRegister} />

                {/* Form Side */}
                <div
                    className={`relative flex flex-1 flex-col justify-center bg-white/92 p-7 backdrop-blur-xl sm:p-10 lg:p-12 ${isRegister ? "lg:order-1" : "lg:order-3"
                        }`}
                >
                    <div className="mx-auto w-full max-w-[380px]">
                        {/* Segmented Login / Register Switcher */}
                        <div className="mb-7 inline-flex rounded-full border border-ink/[0.06] bg-[#f5f3f8] p-1">
                            <button
                                type="button"
                                onClick={() => handleSwitch("login")}
                                className={`rounded-full px-5 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${!isRegister
                                        ? "bg-white text-ink shadow-sm"
                                        : "text-muted hover:text-ink"
                                    }`}
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSwitch("register")}
                                className={`rounded-full px-5 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${isRegister
                                        ? "bg-white text-ink shadow-sm"
                                        : "text-muted hover:text-ink"
                                    }`}
                            >
                                Create account
                            </button>
                        </div>

                        {typeof children === "function" ? children({ onSwitchMode: handleSwitch }) : children}
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes vouchrLiquidSweep {
                    0% { transform: scaleX(0); opacity: 0.95; }
                    45% { transform: scaleX(1.06); opacity: 1; }
                    55% { transform: scaleX(1.06); opacity: 1; }
                    100% { transform: scaleX(0); opacity: 0.92; }
                }
            `}</style>
        </div>
    );
}
