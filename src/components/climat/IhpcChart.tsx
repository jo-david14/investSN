"use client";

// ============================================================
// IHPC — Indice Harmonisé des Prix à la Consommation (inflation)
// Sélecteurs zone + poste + courbe d'inflation (variation annuelle %)
// ============================================================

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { TOOLTIP_STYLE, AXIS_TICK, AXIS_TICK_SM } from "@/components/charts/chartTheme";
import { supabase } from "@/lib/supabase";

const MONTHS_FR = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
];
function fmtMois(m: string): string {
  const parts = String(m).split("-");
  if (parts.length !== 2) return m;
  const mi = Number(parts[1]) - 1;
  if (mi < 0 || mi > 11) return m;
  return `${MONTHS_FR[mi]} ${parts[0].slice(2)}`;
}

// Un point de la courbe : mois "YYYY-MM" + glissement annuel en %
// (null pour les 12 premiers mois, sans équivalent un an avant)
type Pt = { mois: string; yoy: number | null };

export default function IhpcChart() {
  // Listes d'options + valeurs sélectionnées
  const [zones, setZones] = useState<string[]>(["Sénégal"]);
  const [produits, setProduits] = useState<string[]>(["INDICE GLOBAL"]);
  const [zone, setZone] = useState("Sénégal");
  const [produit, setProduit] = useState("INDICE GLOBAL");
  const [series, setSeries] = useState<Pt[]>([]);
  const [loading, setLoading] = useState(true);

  // Au montage : zones + postes distincts (lignes récentes)
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("inflation_ihpc")
        .select("zone,produit,mois")
        .order("mois", { ascending: false })
        .limit(400);
      const zs = new Set<string>();
      const ps = new Set<string>();
      (data || []).forEach((r: any) => {
        if (r.zone) zs.add(r.zone);
        if (r.produit) ps.add(r.produit);
      });
      setZones([...zs].sort((a, b) => (a === "Sénégal" ? -1 : a.localeCompare(b))));
      setProduits([...ps].sort((a, b) => (a === "INDICE GLOBAL" ? -1 : a.localeCompare(b))));
    })();
  }, []);

  // Charge les indices de la paire zone × poste puis calcule
  // l'inflation YoY : indice[m] / indice[m-12] - 1
  useEffect(() => {
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("inflation_ihpc")
        .select("mois,indice")
        .eq("zone", zone)
        .eq("produit", produit)
        .order("mois");
      const idx = (data || [])
        .filter((r: any) => r.indice !== null && r.indice !== undefined)
        .map((r: any) => ({ mois: r.mois, indice: Number(r.indice) }));
      const yoy: Pt[] = idx.map((d, i) => ({
        mois: d.mois,
        yoy:
          i >= 12 && idx[i - 12].indice
            ? Number(((d.indice / idx[i - 12].indice - 1) * 100).toFixed(1))
            : null,
      }));
      setSeries(yoy);
      setLoading(false);
    })();
  }, [zone, produit]);

  const last = [...series].reverse().find((p) => p.yoy !== null);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <label className="text-xs font-semibold text-[#666] uppercase tracking-wider">
          Zone
        </label>
        <select
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          className="text-sm bg-[#f5f5f0] border border-black/10 rounded-lg px-3 py-1.5 outline-none focus:border-[#00853f]"
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
        <label className="text-xs font-semibold text-[#666] uppercase tracking-wider ml-1">
          Poste
        </label>
        <select
          value={produit}
          onChange={(e) => setProduit(e.target.value)}
          className="flex-1 min-w-[180px] text-sm bg-[#f5f5f0] border border-black/10 rounded-lg px-3 py-1.5 outline-none focus:border-[#00853f]"
        >
          {produits.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-72 flex items-center justify-center text-sm text-[#999]">
          Chargement…
        </div>
      ) : series.length === 0 ? (
        <div className="h-72 flex items-center justify-center text-sm text-[#999]">
          Aucune donnée pour cette combinaison.
        </div>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
              <XAxis
                dataKey="mois"
                tickFormatter={fmtMois}
                tick={AXIS_TICK} axisLine={false} tickLine={false}
                minTickGap={28}
                interval="preserveStartEnd"
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                tick={AXIS_TICK} axisLine={false} tickLine={false}
              />
              <Tooltip
                labelFormatter={(l) => fmtMois(String(l))}
                formatter={(v: any) => [`${v}%`, "Inflation (YoY)"]}
                contentStyle={TOOLTIP_STYLE}
              />
              <ReferenceLine y={0} stroke="#999" strokeDasharray="3 3" />
              <Line
                type="monotone"
                dataKey="yoy"
                stroke="#e31b23"
                strokeWidth={2.5}
                dot={false}
                connectNulls
                name="Inflation sur 1 an (%)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {last && (
        <p className="mt-2 text-xs text-[#666]">
          Inflation annuelle <strong>{fmtMois(last.mois)}</strong> — {zone}, {produit.toLowerCase()} :{" "}
          <strong className="text-[#e31b23]">
            +{last.yoy}%
          </strong>
        </p>
      )}
    </div>
  );
}
