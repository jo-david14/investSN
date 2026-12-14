"use client";

// ============================================================
// IPPI — Prix de production industrielle (national, mensuel)
// Comparaison PAR SECTEUR : multi-lignes (base 100) + pastilles
// cliquables pour activer/désactiver les secteurs.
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

// Abréviations des mois pour l'axe X ("2024-05" → "mai 24")
const MONTHS_FR = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
];

// Convertit un mois "YYYY-MM" en libellé lisible
function fmtMois(m: string): string {
  const parts = String(m).split("-");
  if (parts.length !== 2) return m;
  const mi = Number(parts[1]) - 1;
  if (mi < 0 || mi > 11) return m;
  return `${MONTHS_FR[mi]} ${parts[0].slice(2)}`;
}

const PALETTE = ["#00853f", "#e31b23", "#1f9d9d", "#7b5cd6", "#e8833a", "#fdef42"];
const MAX_SECTORS = 6; // plafond de secteurs comparables simultanément

// Normalisation pour le matching (sans accent, minuscule, alphanum)
const norm = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();

// Secteurs retenus par défaut (fragments de matching)
const PREFERRED = [
  "ensemble hors egrenage",
  "produits alimentaires",
  "hydrocarbures",
  "produits chimiques",
  "materiaux mineraux",
  "electricite",
];

export default function IppiChart() {
  const [allSectors, setAllSectors] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, string | number | null>[]>([]);
  const [loading, setLoading] = useState(true);

  // Au montage : liste des secteurs distincts + sélection par défaut
  // (les 5 premiers retrouvés via matching flou sur PREFERRED)
  useEffect(() => {
    (async () => {
      const { data: rows } = await supabase
        .from("ppi_industriel")
        .select("secteur,mois")
        .order("mois", { ascending: false })
        .limit(400);
      const seen = new Set<string>();
      const list: string[] = [];
      (rows || []).forEach((r: any) => {
        if (r.secteur && !seen.has(r.secteur)) {
          seen.add(r.secteur);
          list.push(r.secteur);
        }
      });
      list.sort((a, b) => a.localeCompare(b));
      setAllSectors(list);

      const def: string[] = [];
      for (const p of PREFERRED) {
        const m = list.find((s) => norm(s).includes(p));
        if (m && !def.includes(m)) def.push(m);
        if (def.length >= 5) break;
      }
      if (def.length) setSelected(def);
    })();
  }, []);

  // Série multi-secteurs : pivot mois → { mois, [secteur]: indice }
  useEffect(() => {
    if (!selected.length) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    (async () => {
      const { data: rows } = await supabase
        .from("ppi_industriel")
        .select("secteur,mois,indice")
        .in("secteur", selected)
        .order("mois");
      const byMois: Record<string, Record<string, string | number>> = {};
      (rows || []).forEach((r: any) => {
        if (r.indice === null || r.indice === undefined) return;
        if (!byMois[r.mois]) byMois[r.mois] = { mois: r.mois };
        byMois[r.mois][r.secteur] = Number(r.indice);
      });
      setData(Object.keys(byMois).sort().map((m) => byMois[m]));
      setLoading(false);
    })();
  }, [selected]);

  // Active/désactive un secteur (refuse au-delà de MAX_SECTORS)
  function toggle(s: string) {
    setSelected((prev) =>
      prev.includes(s)
        ? prev.filter((x) => x !== s)
        : prev.length >= MAX_SECTORS
        ? prev
        : [...prev, s]
    );
  }

  const colorFor = (s: string) => PALETTE[selected.indexOf(s) % PALETTE.length];

  return (
    <div>
      {/* Pastilles secteurs cliquables */}
      <div className="flex flex-wrap gap-1.5 mb-3 max-h-[88px] overflow-y-auto">
        {allSectors.map((s) => {
          const on = selected.includes(s);
          const full = selected.length >= MAX_SECTORS && !on;
          return (
            <button
              key={s}
              onClick={() => toggle(s)}
              disabled={full}
              title={full ? `Maximum ${MAX_SECTORS} secteurs` : s}
              className={`flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-full border transition-colors ${
                on
                  ? "bg-white border-black/10 text-[#111] font-semibold"
                  : "bg-[#f5f5f0] border-black/5 text-[#666] hover:border-[#00853f] hover:text-[#00853f]"
              } ${full ? "opacity-40 cursor-not-allowed" : ""}`}
            >
              {on && (
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: colorFor(s) }}
                />
              )}
              {s.length > 34 ? s.slice(0, 32) + "…" : s}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-72 flex items-center justify-center text-sm text-[#999]">
          Chargement…
        </div>
      ) : data.length === 0 || selected.length === 0 ? (
        <div className="h-72 flex items-center justify-center text-sm text-[#999]">
          Sélectionnez au moins un secteur.
        </div>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
              <XAxis
                dataKey="mois"
                tickFormatter={fmtMois}
                tick={AXIS_TICK} axisLine={false} tickLine={false}
                minTickGap={28}
                interval="preserveStartEnd"
              />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                labelFormatter={(l) => fmtMois(String(l))}
                formatter={(v: any, name: any) => [v, name]}
                contentStyle={TOOLTIP_STYLE}
              />
              <ReferenceLine y={100} stroke="#bbb" strokeDasharray="4 4" />
              {selected.map((s) => (
                <Line
                  key={s}
                  type="monotone"
                  dataKey={s}
                  stroke={colorFor(s)}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="mt-2 text-xs text-[#666]">
        Indice base 100 — cliquez sur les pastilles pour comparer jusqu&apos;à{" "}
        {MAX_SECTORS} secteurs ({selected.length} affiché{selected.length > 1 ? "s" : ""}).
      </p>
    </div>
  );
}
