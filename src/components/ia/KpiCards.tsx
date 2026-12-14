"use client";

// ============================================================
// Bandeau de cartes KPI (chiffres clés d'un bloc)
// ============================================================

import { TrendingUp, TrendingDown } from "lucide-react";
import type { Kpi } from "@/lib/ia/types";

type Props = { kpis: Kpi[] };

export default function KpiCards({ kpis }: Props) {
  if (!kpis?.length) return null;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {kpis.map((k, i) => {
        const change = k.change !== null && k.change !== undefined ? Number(k.change) : NaN;
        const hasChange = !Number.isNaN(change);
        const positive = change >= 0;
        return (
          <div
            key={i}
            className="p-4 rounded-2xl bg-white border border-black/5"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#666] mb-1.5 truncate">
              {k.label}
            </p>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span
                className={`font-poppins text-xl font-black ${
                  k.negative ? "text-[#e31b23]" : "text-[#111]"
                }`}
              >
                {k.value}
              </span>
              {k.sub && <span className="text-[11px] text-[#666]">{k.sub}</span>}
            </div>
            {hasChange && (
              <div className="flex items-center gap-1 mt-1 text-[11px]">
                {positive ? (
                  <TrendingUp className="w-3 h-3 text-[#00853f]" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-[#e31b23]" />
                )}
                <span className={positive ? "text-[#00853f]" : "text-[#e31b23]"}>
                  {positive ? "+" : ""}
                  {change.toFixed(1).replace(".", ",")}%
                </span>
                {k.changeLabel && (
                  <span className="text-[#666]">{k.changeLabel}</span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
