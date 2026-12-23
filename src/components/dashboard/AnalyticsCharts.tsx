"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";

export type TMonthlyRevenuePoint = {
  month: string;
  label: string;
  revenue: number;
  transactions: number;
};

export type TStatusBreakdownItem = {
  status: string;
  count: number;
  totalAmount: number;
};

export type TCategoryBreakdownItem = {
  categoryName: string;
  bookingsCount: number;
  revenue: number;
};

const STATUS_COLORS: Record<string, string> = {
  Pending: "#f59e0b",
  Confirmed: "#3b82f6",
  Preparation: "#6366f1",
  "In Progress": "#8b5cf6",
  Completed: "#10b981",
  Rejected: "#ef4444",
  Cancelled: "#6b7280",
};

const FALLBACK_COLORS = [
  "#c2410c",
  "#2563eb",
  "#059669",
  "#7c3aed",
  "#d97706",
  "#64748b",
];

const formatCompact = (value: number): string => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
};

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}

export function MonthlyRevenueChart({ data }: { data: TMonthlyRevenuePoint[] }) {
  const mounted = useMounted();

  if (!mounted) {
    return <div className="h-[260px] w-full animate-pulse rounded-lg bg-muted/40" />;
  }

  if (data.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        No monthly revenue data yet.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="caterproRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#c2410c" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#c2410c" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `৳${formatCompact(Number(v ?? 0))}`}
            width={56}
          />
          <Tooltip
            formatter={(value, name) => {
              const numeric = Number(value ?? 0);
              if (name === "revenue") {
                return [formatCurrency(numeric), "Revenue"];
              }
              return [numeric, "Transactions"];
            }}
            contentStyle={{
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#c2410c"
            strokeWidth={2.2}
            fill="url(#caterproRevenueFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonutChart({ data }: { data: TStatusBreakdownItem[] }) {
  const mounted = useMounted();

  if (!mounted) {
    return <div className="h-[260px] w-full animate-pulse rounded-lg bg-muted/40" />;
  }

  const total = data.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        No bookings recorded yet.
      </div>
    );
  }

  const pieData = data.map((item, idx) => ({
    name: item.status,
    value: item.count,
    totalAmount: item.totalAmount,
    fill:
      STATUS_COLORS[item.status] ??
      FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
  }));

  return (
    <div className="space-y-4">
      <div className="h-[200px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={2}
              stroke="none"
            />
            <Tooltip
              formatter={(value, name) => {
                const count = Number(value ?? 0);
                const pct = Math.round((count / total) * 100);
                return [`${count} (${pct}%)`, String(name ?? "")];
              }}
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid #e5e7eb",
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {pieData.map((entry) => {
          const pct = Math.round((entry.value / total) * 100);
          return (
            <div
              key={entry.name}
              className="flex items-center justify-between gap-2 rounded-md border bg-muted/20 px-2.5 py-1.5 text-xs"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.fill }}
                />
                <span className="truncate font-medium">{entry.name}</span>
              </span>
              <span className="shrink-0 text-muted-foreground">
                {entry.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryBarChart({ data }: { data: TCategoryBreakdownItem[] }) {
  const mounted = useMounted();

  if (!mounted) {
    return <div className="h-[260px] w-full animate-pulse rounded-lg bg-muted/40" />;
  }

  if (data.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        No category booking activity yet.
      </div>
    );
  }

  const topCategories = data.slice(0, 6);

  return (
    <div className="h-[260px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={topCategories}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
          <XAxis
            dataKey="categoryName"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            formatter={(value, name) => {
              const numeric = Number(value ?? 0);
              if (name === "bookingsCount") return [numeric, "Bookings"];
              return [formatCurrency(numeric), "Paid Revenue"];
            }}
            contentStyle={{
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="bookingsCount"
            fill="#2563eb"
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}