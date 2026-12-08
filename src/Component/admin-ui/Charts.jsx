import React, { useState } from 'react';

// Small dependency-free SVG charts for the admin dashboard.

export const COLORS = {
    accounts: '#2563eb', // blue-600
    members: '#0d9488', // teal-600
    approved: '#16a34a', // green-600
    pending: '#f59e0b', // amber-500
    empty: '#cbd5e1', // slate-300
};

export const Legend = ({ items }) => (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        {items.map((it) => (
            <span key={it.label} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} />
                {it.label}
            </span>
        ))}
    </div>
);

/**
 * Grouped vertical bars.
 * data: [{ label, values: { [seriesKey]: number } }]
 * series: [{ key, label, color }]
 */
export const GroupedBarChart = ({ data, series, height = 220, onBarClick }) => {
    const [hover, setHover] = useState(null);
    const width = 640;
    const pad = { top: 16, right: 8, bottom: 28, left: 32 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = Math.max(1, ...data.flatMap((d) => series.map((s) => d.values[s.key] || 0)));
    const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
    const ticks = [0, niceMax / 2, niceMax].map((t) => Math.round(t));
    const group = innerW / data.length;
    const barW = Math.min(18, (group * 0.7) / series.length);

    return (
        <div className="relative">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img">
                {ticks.map((t) => {
                    const y = pad.top + innerH - (t / niceMax) * innerH;
                    return (
                        <g key={t}>
                            <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#e5e7eb" />
                            <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="11" fill="#9ca3af">
                                {t}
                            </text>
                        </g>
                    );
                })}
                {data.map((d, i) => {
                    const gx = pad.left + i * group;
                    const startX = gx + (group - barW * series.length) / 2;
                    const isHover = hover === i;
                    return (
                        <g
                            key={d.label + i}
                            onMouseEnter={() => setHover(i)}
                            onMouseLeave={() => setHover(null)}
                            onClick={() => onBarClick?.(d)}
                            className={onBarClick ? 'cursor-pointer' : undefined}
                        >
                            <rect x={gx} y={pad.top} width={group} height={innerH} fill={isHover ? '#f1f5f9' : 'transparent'} />
                            {series.map((s, si) => {
                                const v = d.values[s.key] || 0;
                                const h = (v / niceMax) * innerH;
                                return (
                                    <rect
                                        key={s.key}
                                        x={startX + si * barW}
                                        y={pad.top + innerH - h}
                                        width={barW - 2}
                                        height={Math.max(h, v ? 2 : 0)}
                                        rx="2"
                                        fill={s.color}
                                    />
                                );
                            })}
                            <text x={gx + group / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="#6b7280">
                                {data.length <= 14 || i % Math.ceil(data.length / 12) === 0 || i === data.length - 1 ? d.shortLabel || d.label : ''}
                            </text>
                        </g>
                    );
                })}
            </svg>
            {hover !== null && data[hover] && (
                <div
                    className="pointer-events-none absolute top-0 rounded-md bg-gray-900 px-3 py-2 text-xs text-white shadow-lg"
                    style={{
                        left: `${((pad.left + (hover + 0.5) * group) / width) * 100}%`,
                        transform: 'translateX(-50%)',
                    }}
                >
                    <div className="font-semibold mb-0.5">{data[hover].title || data[hover].label}</div>
                    {series.map((s) => (
                        <div key={s.key} className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                            {s.label}: <span className="font-semibold">{data[hover].values[s.key] || 0}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

/**
 * Donut chart. segments: [{ key, label, value, color }]
 */
export const DonutChart = ({ segments, centerLabel, centerValue, onSegmentClick, active }) => {
    const [hover, setHover] = useState(null);
    const total = segments.reduce((a, s) => a + s.value, 0);
    const r = 70;
    const stroke = 22;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const shown = hover ? segments.find((s) => s.key === hover) : null;

    return (
        <div className="flex flex-col sm:flex-row items-center gap-6">
            <svg viewBox="0 0 200 200" className="w-44 h-44 shrink-0">
                <g transform="rotate(-90 100 100)">
                <circle cx="100" cy="100" r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
                {total > 0 &&
                    segments.map((s) => {
                        const len = (s.value / total) * c;
                        const el = (
                            <circle
                                key={s.key}
                                cx="100"
                                cy="100"
                                r={r}
                                fill="none"
                                stroke={s.color}
                                strokeWidth={hover === s.key || active === s.key ? stroke + 6 : stroke}
                                strokeDasharray={`${len} ${c - len}`}
                                strokeDashoffset={-offset}
                                className="cursor-pointer transition-all"
                                onMouseEnter={() => setHover(s.key)}
                                onMouseLeave={() => setHover(null)}
                                onClick={() => onSegmentClick?.(s.key)}
                            />
                        );
                        offset += len;
                        return el;
                    })}
                </g>
                <g>
                    <text x="100" y="96" textAnchor="middle" fontSize="28" fontWeight="700" fill="#111827">
                        {shown ? shown.value : centerValue}
                    </text>
                    <text x="100" y="118" textAnchor="middle" fontSize="12" fill="#6b7280">
                        {shown ? shown.label : centerLabel}
                    </text>
                </g>
            </svg>
            <ul className="w-full space-y-2">
                {segments.map((s) => {
                    const pct = total ? Math.round((s.value / total) * 100) : 0;
                    return (
                        <li key={s.key}>
                            <button
                                type="button"
                                onClick={() => onSegmentClick?.(s.key)}
                                onMouseEnter={() => setHover(s.key)}
                                onMouseLeave={() => setHover(null)}
                                className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
                                    active === s.key ? 'bg-gray-100' : 'hover:bg-gray-50'
                                }`}
                            >
                                <span className="flex items-center gap-2 text-gray-700">
                                    <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                                    {s.label}
                                </span>
                                <span className="tabular-nums text-gray-900 font-medium">
                                    {s.value} <span className="text-gray-400 font-normal">({pct}%)</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

/**
 * Horizontal stacked bars, one row per item.
 * rows: [{ key, label, parts: [{ key, value, color, label }] }]
 */
export const StackedBarList = ({ rows, onRowClick, active, emptyText = 'No data yet' }) => {
    const max = Math.max(1, ...rows.map((r) => r.parts.reduce((a, p) => a + p.value, 0)));
    if (!rows.length) return <p className="text-sm text-gray-500">{emptyText}</p>;
    return (
        <ul className="space-y-3">
            {rows.map((r) => {
                const total = r.parts.reduce((a, p) => a + p.value, 0);
                return (
                    <li key={r.key}>
                        <button
                            type="button"
                            onClick={() => onRowClick?.(r.key)}
                            className={`group w-full text-left rounded-md p-1.5 -m-1.5 transition-colors ${
                                active === r.key ? 'bg-blue-50' : 'hover:bg-gray-50'
                            }`}
                            title={r.parts.map((p) => `${p.label}: ${p.value}`).join(' · ')}
                        >
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-700">{r.label}</span>
                                <span className="tabular-nums font-medium text-gray-900">{total}</span>
                            </div>
                            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                                {r.parts.map((p) => (
                                    <div
                                        key={p.key}
                                        style={{ width: `${(p.value / max) * 100}%`, background: p.color }}
                                        className="h-full transition-all"
                                    />
                                ))}
                            </div>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
};

/** Simple percentage bars: rows [{ key, label, value, total }] */
export const PercentBars = ({ rows, color = COLORS.members }) => (
    <ul className="space-y-3">
        {rows.map((r) => {
            const pct = r.total ? Math.round((r.value / r.total) * 100) : 0;
            return (
                <li key={r.key}>
                    <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-700">{r.label}</span>
                        <span className="tabular-nums text-gray-900">
                            <span className="font-medium">{pct}%</span>{' '}
                            <span className="text-gray-400">
                                ({r.value}/{r.total})
                            </span>
                        </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                    </div>
                </li>
            );
        })}
    </ul>
);
