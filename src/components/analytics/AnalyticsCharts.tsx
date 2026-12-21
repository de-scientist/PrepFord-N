"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function KpiCard({
  label,
  value,
  subtext,
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  tone?: "default" | "teal" | "emerald" | "amber" | "navy";
}) {
  const accent = {
    default: "border-[#D6E9E3] dark:border-slate-800",
    teal: "border-[#0A6265]/30 dark:border-teal-800/70",
    emerald: "border-[#D6E9E3] dark:border-emerald-800/70",
    amber: "border-[#C58B43]/40 dark:border-amber-800/70",
    navy: "border-[#193B42]/25 dark:border-sky-800/70",
  }[tone];

  return (
    <div
      className={`rounded-2xl border bg-card p-5 shadow-xs transition-colors ${accent}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#193B42] dark:text-white">{value}</p>
          {subtext && (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{subtext}</p>
          )}
        </div>
        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D6E9E3]/70 text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

const CHART_MARGIN = { top: 10, right: 16, left: -12, bottom: 0 };
const TOOLTIP_CONTENT_STYLE: React.CSSProperties = {
  borderRadius: "12px",
  border: "1px solid var(--border, #cbd5e1)",
  backgroundColor: "var(--popover, #ffffff)",
  color: "var(--popover-foreground, #0f172a)",
  fontSize: "12px",
};

export function PerformanceTrendAreaChart({
  data,
}: {
  data: { label: string; score: number; mode: string }[];
}) {
  const serialized = JSON.stringify(data);
  const stableData = React.useMemo(
    () => data,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serialized]
  );

  if (stableData.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Complete an assessment to view longitudinal score trends.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={stableData} margin={CHART_MARGIN}>
          <defs>
            <linearGradient id="prepfordScoreGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0A6265" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#0A6265" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#64748b" />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" unit="%" />
          <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} />
          <Area
            type="monotone"
            dataKey="score"
            name="Score %"
            stroke="#0A6265"
            strokeWidth={2.5}
            fill="url(#prepfordScoreGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const BAR_RADIUS: [number, number, number, number] = [6, 6, 0, 0];
const AXIS_TICK = { fontSize: 12 };

function formatClientNeedsTooltip(
  value: unknown,
  _name: unknown,
  item: { payload?: { unassessed?: boolean; name?: string } }
) {
  const payload = item?.payload;
  if (payload?.unassessed) return ["Not yet assessed", payload.name ?? ""];
  return [`${value}%`, payload?.name ?? "Mastery"];
}

export function ClientNeedsBarChart({
  data,
}: {
  data: { code: string; name: string; score: number | null }[];
}) {
  const serialized = JSON.stringify(data);
  const chartData = React.useMemo(
    () =>
      data.map((d) => ({
        code: d.code,
        name: d.name,
        score: d.score ?? 10,
        unassessed: d.score === null,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serialized]
  );

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={CHART_MARGIN}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
          <XAxis dataKey="code" tick={AXIS_TICK} stroke="#64748b" />
          <YAxis domain={[0, 100]} tick={AXIS_TICK} stroke="#64748b" unit="%" />
          <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} formatter={formatClientNeedsTooltip} />
          <Bar dataKey="score" radius={BAR_RADIUS}>
            {chartData.map((entry) => (
              <Cell
                key={entry.code}
                fill={
                  entry.unassessed
                    ? "#D6E9E3"
                    : entry.score >= 75
                      ? "#0A6265"
                      : entry.score >= 65
                        ? "#193B42"
                        : "#C58B43"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const PIE_COLORS = ["#0A6265", "#193B42", "#C58B43", "#D6E9E3"];

export function ScoreDistributionChart({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  const serialized = JSON.stringify(data);
  const nonZero = React.useMemo(
    () => data.filter((d) => d.value > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serialized]
  );
  if (nonZero.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No scored attempts in this timeframe.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={nonZero}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={48}
            outerRadius={78}
            paddingAngle={3}
          >
            {nonZero.map((entry, i) => (
              <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
