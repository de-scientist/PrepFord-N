"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import type { TrendDataPoint } from "@/lib/learner/clinicalPathway";

export interface TrendChartProps {
  data: TrendDataPoint[];
  pathwayLabel: string;
  accentColor?: string;
  targetPassMark?: number;
  height?: number;
  emptyMessage?: string;
}

/**
 * Pathway-aware, accessible performance TrendChart built on PrepFord's existing Recharts dependency.
 * Gracefully handles empty and single-point datasets without fabricating trends.
 */
export function TrendChart({
  data,
  pathwayLabel,
  accentColor = "#0F766E",
  targetPassMark = 75,
  height = 240,
  emptyMessage,
}: TrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        role="status"
        aria-label={`${pathwayLabel} performance trend unavailable`}
        className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-10 text-center"
        style={{ minHeight: height }}
      >
        <p className="text-sm font-semibold text-slate-700">No Performance Trend Yet</p>
        <p className="mt-1 max-w-sm text-xs text-slate-500">
          {emptyMessage ??
            `Complete ${pathwayLabel} practice exams to plot your score trajectory over time.`}
        </p>
      </div>
    );
  }

  const latest = data[data.length - 1];
  const earliest = data[0];
  const delta = data.length >= 2 ? latest.score - earliest.score : null;

  return (
    <div className="w-full" data-testid="learner-trend-chart">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Showing <strong>{data.length}</strong> completed{" "}
          {data.length === 1 ? "attempt" : "attempts"} ({pathwayLabel})
        </span>
        {delta !== null ? (
          <span
            className={`rounded-full px-2.5 py-0.5 font-bold ${
              delta > 0
                ? "bg-emerald-100 text-emerald-800"
                : delta < 0
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 text-slate-700"
            }`}
          >
            {delta > 0 ? `+${delta}%` : `${delta}%`} since first attempt
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
            Complete 1 more exam to compare trend
          </span>
        )}
      </div>

      <div
        role="img"
        aria-label={`${pathwayLabel} score trend chart across ${data.length} exam attempts. Latest score ${latest.score}%.`}
        style={{ width: "100%", height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
            <defs>
              <linearGradient id="learnerTrendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={accentColor} stopOpacity={0.35} />
                <stop offset="95%" stopColor={accentColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="dateLabel"
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={{ stroke: "#cbd5e1" }}
            />
            <YAxis
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0]?.payload as TrendDataPoint | undefined;
                if (!point) return null;
                return (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    <p className="font-bold text-slate-900">{point.examTitle}</p>
                    <p className="text-[11px] text-slate-500">{point.dateLabel}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-4">
                      <span className="text-slate-600">Score:</span>
                      <span className="font-black text-slate-900">{point.score}%</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-600">Benchmark:</span>
                      <span className="font-semibold text-slate-700">{point.passMark}%</span>
                    </div>
                  </div>
                );
              }}
            />
            <ReferenceLine
              y={targetPassMark}
              stroke="#142B4A"
              strokeDasharray="4 4"
              label={{
                value: `${targetPassMark}% Benchmark`,
                position: "insideTopRight",
                fill: "#142B4A",
                fontSize: 10,
                fontWeight: 700,
              }}
            />
            <Area
              type="monotone"
              dataKey="score"
              name="Exam Score"
              stroke={accentColor}
              strokeWidth={2.5}
              fill="url(#learnerTrendGradient)"
              dot={{ r: 4, fill: accentColor, strokeWidth: 2, stroke: "#ffffff" }}
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
