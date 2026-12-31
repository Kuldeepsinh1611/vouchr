import { useId, useState } from "react";

/**
 * Smooth micro sparkline with optional dashed baseline and area tint.
 */
export function Sparkline({
    data = [],
    color = "#14151a",
    height = 38,
    fill = true,
    showDot = true,
    dashed = false,
}) {
    const gradId = useId().replace(/:/g, "");
    const values = data.length > 1 ? data : [0, 2, 1, 3, 2, 4, 3];
    const width = 140;
    const pad = 4;
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const range = max - min || 1;

    const pts = values.map((v, i) => {
        const x = pad + (i / (values.length - 1)) * (width - pad * 2);
        const y = height - pad - ((v - min) / range) * (height - pad * 2);
        return [x, y];
    });

    const linePath = pts.reduce((acc, [x, y], i) => {
        if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        const [px, py] = pts[i - 1];
        const cx = ((px + x) / 2).toFixed(1);
        return `${acc} C ${cx} ${py.toFixed(1)}, ${cx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    }, "");

    const last = pts[pts.length - 1];
    const areaPath = `${linePath} L ${last[0].toFixed(1)} ${height} L ${pts[0][0].toFixed(1)} ${height} Z`;

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible" style={{ height }}>
            {fill && (
                <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.2" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
            )}
            {fill && <path d={areaPath} fill={`url(#${gradId})`} />}
            <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={dashed ? "4 3" : undefined}
            />
            {showDot && (
                <circle cx={last[0]} cy={last[1]} r="3" fill="#ffffff" stroke={color} strokeWidth="2" />
            )}
        </svg>
    );
}

/**
 * Tiny capsule vertical bar cluster matching the compact KPI cards in the reference.
 */
export function MiniBars({ data = [], color = "#14151a", height = 28 }) {
    const values = data.length ? data : [3, 5, 4, 7, 6, 8, 5, 9];
    const max = Math.max(...values, 1);

    return (
        <div className="flex items-end gap-[3px]" style={{ height }}>
            {values.map((v, i) => {
                const pct = Math.max((v / max) * 100, 18);
                const isLast = i === values.length - 1;
                return (
                    <span
                        key={i}
                        className="w-[4px] rounded-full transition-all duration-300"
                        style={{
                            height: `${pct}%`,
                            backgroundColor: isLast ? color : "rgba(20, 21, 26, 0.14)",
                        }}
                    />
                );
            })}
        </div>
    );
}

/**
 * Rounded vertical bar chart with neutral slate bars and highlighted peak/active bar.
 */
export function RoundedBarChart({
    data = [],
    height = 200,
    formatValue = (v) => String(v),
    highlightLast = true,
}) {
    const [hoverIdx, setHoverIdx] = useState(null);
    const max = Math.max(...data.map((d) => Number(d.value || 0)), 1);
    const peakIndex = data.reduce(
        (best, item, idx) => (Number(item.value || 0) >= Number(data[best]?.value || 0) ? idx : best),
        0
    );

    return (
        <div className="w-full select-none">
            <div className="relative flex items-end justify-between gap-2 sm:gap-3" style={{ height }}>
                {/* Subtle horizontal guides */}
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                    {[0, 1, 2, 3].map((row) => (
                        <div key={row} className="w-full border-t border-dashed border-ink/[0.06]" />
                    ))}
                </div>

                {data.map((item, i) => {
                    const value = Number(item.value || 0);
                    const pct = Math.max((value / max) * 86, value > 0 ? 10 : 5);
                    const isHighlighted = hoverIdx === i || (hoverIdx === null && (highlightLast ? i === peakIndex : false));
                    return (
                        <div
                            key={`${item.label}-${i}`}
                            className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end"
                            onMouseEnter={() => setHoverIdx(i)}
                            onMouseLeave={() => setHoverIdx(null)}
                        >
                            {hoverIdx === i && (
                                <div className="pointer-events-none absolute -top-2 z-20 -translate-y-full whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg">
                                    {item.label}: {formatValue(value)}
                                </div>
                            )}
                            <div
                                className="vouchr-bar-grow w-full max-w-[34px] rounded-xl transition-all duration-300"
                                style={{
                                    height: `${pct}%`,
                                    animationDelay: `${i * 35}ms`,
                                    background: isHighlighted
                                        ? "linear-gradient(180deg, #14151a 0%, #3a3d49 100%)"
                                        : "linear-gradient(180deg, rgba(20,21,26,0.16) 0%, rgba(20,21,26,0.06) 100%)",
                                }}
                            />
                        </div>
                    );
                })}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 sm:gap-3">
                {data.map((item, i) => (
                    <span
                        key={`lbl-${item.label}-${i}`}
                        className={`flex-1 truncate text-center text-[11px] font-medium transition-colors ${hoverIdx === i || (hoverIdx === null && i === peakIndex)
                                ? "text-ink"
                                : "text-subtle"
                            }`}
                    >
                        {item.label}
                    </span>
                ))}
            </div>
        </div>
    );
}

/**
 * Dual smooth area comparison chart inspired by the Starloom Finance & Home charts.
 */
export function AreaComparisonChart({
    data = [],
    primaryKey = "billed",
    secondaryKey = "collected",
    primaryColor = "#7c6cf0",
    secondaryColor = "#129963",
    height = 190,
    formatValue = (v) => String(v),
}) {
    const idPrefix = useId().replace(/:/g, "");
    const [hoverIdx, setHoverIdx] = useState(null);

    const points = data.length > 1 ? data : [
        { label: "Jul", billed: 0, collected: 0 },
        { label: "Aug", billed: 0, collected: 0 },
    ];

    const width = 560;
    const padX = 18;
    const padTop = 18;
    const padBottom = 10;
    const maxVal = Math.max(
        ...points.flatMap((p) => [Number(p[primaryKey] || 0), Number(p[secondaryKey] || 0)]),
        1
    );

    const toXY = (key) =>
        points.map((p, i) => {
            const x = padX + (i / (points.length - 1)) * (width - padX * 2);
            const y = padTop + (1 - Number(p[key] || 0) / maxVal) * (height - padTop - padBottom);
            return [x, y];
        });

    const smoothPath = (pts) =>
        pts.reduce((acc, [x, y], i) => {
            if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
            const [px, py] = pts[i - 1];
            const cx = ((px + x) / 2).toFixed(1);
            return `${acc} C ${cx} ${py.toFixed(1)}, ${cx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
        }, "");

    const pPts = toXY(primaryKey);
    const sPts = toXY(secondaryKey);
    const pLine = smoothPath(pPts);
    const sLine = smoothPath(sPts);
    const pArea = `${pLine} L ${pPts[pPts.length - 1][0]} ${height} L ${pPts[0][0]} ${height} Z`;
    const sArea = `${sLine} L ${sPts[sPts.length - 1][0]} ${height} L ${sPts[0][0]} ${height} Z`;

    return (
        <div className="relative w-full">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible" style={{ height }}>
                <defs>
                    <linearGradient id={`${idPrefix}-p`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={primaryColor} stopOpacity="0.22" />
                        <stop offset="100%" stopColor={primaryColor} stopOpacity="0.01" />
                    </linearGradient>
                    <linearGradient id={`${idPrefix}-s`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.24" />
                        <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.01" />
                    </linearGradient>
                </defs>

                {[0.2, 0.5, 0.8].map((r) => (
                    <line
                        key={r}
                        x1={padX}
                        x2={width - padX}
                        y1={height * r}
                        y2={height * r}
                        stroke="rgba(20,21,26,0.06)"
                        strokeDasharray="4 4"
                    />
                ))}

                <path d={pArea} fill={`url(#${idPrefix}-p)`} />
                <path d={pLine} fill="none" stroke={primaryColor} strokeWidth="2.2" strokeLinecap="round" />

                <path d={sArea} fill={`url(#${idPrefix}-s)`} />
                <path d={sLine} fill="none" stroke={secondaryColor} strokeWidth="2.2" strokeLinecap="round" />

                {points.map((pt, i) => {
                    const [x, py] = pPts[i];
                    const [, sy] = sPts[i];
                    const hitW = (width - padX * 2) / Math.max(points.length - 1, 1);
                    return (
                        <g key={pt.label} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)}>
                            {hoverIdx === i && (
                                <>
                                    <line x1={x} x2={x} y1={padTop} y2={height} stroke="rgba(20,21,26,0.12)" strokeDasharray="3 3" />
                                    <circle cx={x} cy={py} r="4.5" fill="#fff" stroke={primaryColor} strokeWidth="2.4" />
                                    <circle cx={x} cy={sy} r="4.5" fill="#fff" stroke={secondaryColor} strokeWidth="2.4" />
                                </>
                            )}
                            <rect
                                x={x - hitW / 2}
                                y={0}
                                width={hitW}
                                height={height}
                                fill="transparent"
                                className="cursor-pointer"
                            />
                        </g>
                    );
                })}
            </svg>

            {hoverIdx !== null && points[hoverIdx] && (
                <div
                    className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-2xl border border-white/90 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-md"
                    style={{ left: `${(hoverIdx / Math.max(points.length - 1, 1)) * 84 + 8}%` }}
                >
                    <p className="font-semibold text-ink">{points[hoverIdx].label}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-muted">
                        <span className="h-2 w-2 rounded-full" style={{ background: primaryColor }} />
                        <span>Billed:</span>
                        <span className="font-semibold text-ink tabular-nums">{formatValue(points[hoverIdx][primaryKey])}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-muted">
                        <span className="h-2 w-2 rounded-full" style={{ background: secondaryColor }} />
                        <span>Paid:</span>
                        <span className="font-semibold text-ink tabular-nums">{formatValue(points[hoverIdx][secondaryKey])}</span>
                    </div>
                </div>
            )}

            <div className="mt-2 flex items-center justify-between px-2">
                {points.map((p, i) => (
                    <span
                        key={`x-${p.label}-${i}`}
                        className={`text-[11px] font-medium ${hoverIdx === i ? "text-ink" : "text-subtle"}`}
                    >
                        {p.label}
                    </span>
                ))}
            </div>
        </div>
    );
}

/**
 * Clean donut ring chart for status / breakdown summaries.
 */
export function DonutChart({ segments = [], size = 128, strokeWidth = 16, centerLabel, centerValue }) {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const total = segments.reduce((sum, s) => sum + Number(s.value || 0), 0) || 1;
    let offset = 0;

    return (
        <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(20,21,26,0.06)"
                    strokeWidth={strokeWidth}
                />
                {segments.map((seg, i) => {
                    const value = Number(seg.value || 0);
                    if (value <= 0) return null;
                    const dash = (value / total) * circumference;
                    const gap = segments.length > 1 ? 3 : 0;
                    const el = (
                        <circle
                            key={`${seg.label}-${i}`}
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={`${Math.max(dash - gap, 0)} ${circumference}`}
                            strokeDashoffset={-offset}
                            strokeLinecap="round"
                            className="transition-all duration-500"
                        />
                    );
                    offset += dash;
                    return el;
                })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {centerLabel && <span className="text-[10px] font-medium uppercase tracking-wide text-subtle">{centerLabel}</span>}
                {centerValue && <span className="text-base font-bold tracking-tight text-ink tabular-nums">{centerValue}</span>}
            </div>
        </div>
    );
}
