"use client";

import { useEffect, useState } from "react";
import { ShoppingCart, TrendingUp } from "lucide-react";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

type DataPoint = {
  label: string;
  revenue: number;
  orders: number;
};

const PERIODS = ["7 Days", "30 Days", "90 Days", "1 Year"] as const;
type PeriodType = (typeof PERIODS)[number];

export function AdminDashboardSalesChart() {
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>("7 Days");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [data, setData] = useState<DataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/analytics/sales?period=${encodeURIComponent(selectedPeriod)}`, {
      signal: controller.signal
    })
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((json: { points?: DataPoint[] } | null) => {
        if (!controller.signal.aborted) {
          setData(Array.isArray(json?.points) ? json.points : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setData([]);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedPeriod]);

  const safeData: DataPoint[] =
    data.length > 0
      ? data
      : ["P1", "P2", "P3", "P4", "P5", "P6", "P7"].map((label) => ({
          label,
          revenue: 0,
          orders: 0
        }));

  const totalRevenue = safeData.reduce((sum, d) => sum + d.revenue, 0);
  const totalOrders = safeData.reduce((sum, d) => sum + d.orders, 0);
  const maxRevenue = Math.max(...safeData.map((d) => d.revenue), 100);
  const activePoint = activeIndex !== null ? safeData[activeIndex] ?? null : null;

  const width = 640;
  const height = 220;
  const padL = 16;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const points = safeData.map((d, i) => ({
    x: padL + (i / (safeData.length - 1 || 1)) * chartW,
    y: padT + chartH - (d.revenue / maxRevenue) * chartH,
    data: d,
    index: i
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`;

  return (
    <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Revenue Trend
          </p>
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="tabular text-2xl font-semibold text-foreground">
              {formatMoney(activePoint ? activePoint.revenue : totalRevenue)}
            </p>
            <span className="tabular inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              <ShoppingCart size={12} aria-hidden="true" />
              {activePoint ? activePoint.orders : totalOrders} orders
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {activePoint ? `Selected period: ${activePoint.label}` : `Showing ${selectedPeriod}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-full border border-border bg-muted p-1">
          {PERIODS.map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => {
                setLoading(true);
                setActiveIndex(null);
                setSelectedPeriod(period);
              }}
              className={cn(
                "inline-flex min-h-[44px] items-center rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer",
                selectedPeriod === period
                  ? "bg-surface text-foreground shadow-[var(--shadow-sm)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {period}
            </button>
          ))}
        </div>
      </div>

      <div className={cn("relative w-full transition-opacity", loading && "opacity-60")}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Sales revenue trend over ${selectedPeriod}`}
          className="h-[220px] w-full overflow-visible"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((step) => {
            const y = padT + chartH * step;
            return (
              <line
                key={step}
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={step === 1 ? undefined : "4 4"}
              />
            );
          })}

          <path d={areaPath} fill="var(--accent)" fillOpacity="0.12" />
          <path
            d={linePath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((p) => {
            const active = activeIndex === p.index;
            return (
              <g
                key={p.data.label + p.index}
                onMouseEnter={() => setActiveIndex(p.index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(p.index)}
                onBlur={() => setActiveIndex(null)}
                tabIndex={0}
                role="button"
                aria-label={`${p.data.label}: ${formatMoney(p.data.revenue)}, ${p.data.orders} orders`}
                className="cursor-pointer outline-none focus-visible:[&>circle]:stroke-[var(--ring)] focus-visible:[&>circle]:stroke-[3]"
              >
                <rect
                  x={p.x - chartW / safeData.length / 2}
                  y={padT}
                  width={chartW / safeData.length}
                  height={chartH}
                  fill="transparent"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={active ? 6 : 3.5}
                  fill="var(--accent)"
                  stroke="var(--surface)"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  fill="var(--muted-foreground)"
                  fontSize="11"
                >
                  {p.data.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {data.length === 0 && !loading && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <TrendingUp size={13} aria-hidden="true" />
          <span>No paid or confirmed orders recorded inside this window.</span>
        </p>
      )}
    </section>
  );
}
