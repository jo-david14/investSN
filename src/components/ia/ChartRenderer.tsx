"use client";

// ============================================================
// Rendu d'un graphique selon son type (Recharts)
// ============================================================

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import type { ChartType, DataPoint, ResultMeta } from "@/lib/ia/types";
import { fmt, fmtCompact } from "@/lib/ia/format";
import MapChart from "./MapChart";

// Palette (vert Sénégal + accents)
const PALETTE = ["#00853f", "#e0a800", "#e31b23", "#1f9d9d", "#7b5cd6", "#e8833a"];

const GRID = "#eaeae0";
const AXIS = "#8a8a80";

// Infère les séries numériques si meta.yKeys est absent
function inferYKeys(data: DataPoint[], meta: ResultMeta | undefined): string[] {
  if (meta?.yKeys && meta.yKeys.length) return meta.yKeys;
  const sample = data[0];
  if (!sample) return [];
  return Object.keys(sample).filter(
    (k) =>
      k !== meta?.xKey &&
      k !== meta?.nameKey &&
      typeof sample[k] === "number"
  );
}

function TooltipBox({
  active,
  payload,
  label,
  unit,
}: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-white/95 backdrop-blur px-3 py-2 shadow-lg border border-black/5 text-xs">
      {label !== undefined && (
        <p className="font-semibold text-[#111] mb-1">{String(label)}</p>
      )}
      {payload.map((p: any, i: number) => (
        <p key={i} className="flex items-center gap-2 text-[#444]">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ background: p.color || p.fill }}
          />
          <span className="capitalize">{p.name} :</span>
          <span className="font-semibold text-[#111]">
            {typeof p.value === "number" ? fmt(p.value) : String(p.value)}
          </span>
          {unit && <span className="text-[#999]">{unit}</span>}
        </p>
      ))}
    </div>
  );
}

type Props = {
  chartType: ChartType;
  chartData: DataPoint[];
  dataByKey?: Record<string, number | null>;
  meta?: ResultMeta;
};

export default function ChartRenderer({
  chartType,
  chartData,
  dataByKey,
  meta,
}: Props) {
  if (!chartData?.length) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-[#999]">
        Aucune donnée à afficher.
      </div>
    );
  }

  // Carte : déléguer à MapChart
  if (chartType === "map") {
    return <MapChart dataByKey={dataByKey || {}} unit={meta?.mapUnit || meta?.unit} />;
  }

  // KPI seul : pas de graphique
  if (chartType === "kpi") return null;

  const xKey = meta?.xKey ?? "annee";
  const nameKey = meta?.nameKey ?? "name";
  const yKeys = inferYKeys(chartData, meta);
  const unit = meta?.unit;
  const single = yKeys.length <= 1;
  const tooltipProps = { content: <TooltipBox unit={unit} /> };

  // ---- Pie / donut ----
  if (chartType === "pie") {
    const yk = yKeys[0] ?? "value";
    return (
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey={yk}
              nameKey={nameKey}
              cx="50%"
              cy="50%"
              outerRadius={95}
              innerRadius={48}
              paddingAngle={3}
              cornerRadius={6}
              label={({ part, name }: any) => {
                if (part !== undefined) return `${name} · ${part}%`;
                return String(name);
              }}
              labelLine={false}
            >
              {chartData.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(_v: any, _n: any, e: any) =>
                `${e?.payload?.[nameKey]} : ${fmt(e?.payload?.[yk])}${
                  e?.payload?.part !== undefined ? ` (${e.payload.part}%)` : ""
                }`
              }
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ---- Barres horizontales (classement) ----
  if (chartType === "bar_h") {
    return (
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 0, right: 20, bottom: 0, left: 10 }}
          >
            <CartesianGrid strokeDasharray="4 4" stroke={GRID} />
            <XAxis
              type="number"
              tickFormatter={(v) => fmtCompact(v)}
              tick={{ fontSize: 11, fill: AXIS }}
            />
            <YAxis
              type="category"
              dataKey={nameKey}
              tick={{ fontSize: 11, fill: "#8a8a80" }}
              width={110}
            />
            <Tooltip {...tooltipProps} />
            {yKeys.map((k, i) => (
              <Bar
                key={k}
                dataKey={k}
                fill={PALETTE[i % PALETTE.length]}
                radius={[0, 8, 8, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ---- Aires (comparaison de flux) ----
  if (chartType === "area") {
    return (
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke={GRID} vertical={false} />
            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 11, fill: AXIS }}
              minTickGap={24}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={(v) => fmtCompact(v)}
              tick={{ fontSize: 11, fill: AXIS }}
            />
            <Tooltip {...tooltipProps} />
            {yKeys.map((k, i) => (
              <Area
                key={k}
                type="monotone"
                dataKey={k}
                stroke={PALETTE[i % PALETTE.length]}
                fill={PALETTE[i % PALETTE.length] + "33"}
                strokeWidth={2}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ---- Courbe ----
  if (chartType === "line") {
    return (
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke={GRID} vertical={false} />
            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 11, fill: AXIS }}
              minTickGap={24}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={(v) => fmtCompact(v)}
              tick={{ fontSize: 11, fill: AXIS }}
            />
            <Tooltip {...tooltipProps} />
            {yKeys.map((k, i) => (
              <Line
                key={k}
                type="monotone"
                dataKey={k}
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth={3}
                dot={{ r: 3, fill: PALETTE[i % PALETTE.length] }}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // ---- Barres verticales (défaut) ----
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke={GRID} vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: AXIS }} />
          <YAxis
            tickFormatter={(v) => fmtCompact(v)}
            tick={{ fontSize: 11, fill: AXIS }}
          />
          <Tooltip {...tooltipProps} />
          {yKeys.map((k, i) => (
            <Bar
              key={k}
              dataKey={k}
              fill={single ? "url(#barGreen)" : PALETTE[i % PALETTE.length]}
              radius={[8, 8, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
