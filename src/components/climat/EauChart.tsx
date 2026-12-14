"use client";

// ============================================================
// Eau — Production & ventes SENEAU (annuel, par zone × catégorie)
// Sélecteurs indicateur + zone + catégorie + barres annuelles (m³)
// ============================================================

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { TOOLTIP_STYLE, AXIS_TICK, AXIS_TICK_SM } from "@/components/charts/chartTheme";
import { supabase } from "@/lib/supabase";

const fmtCompact = (n: number) => {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(".", ",") + " M";
  if (abs >= 1_000) return (n / 1_000).toFixed(0) + " K";
  return String(Math.round(n));
};
const fmt = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 0 });

// Un point de la série : volumes annuels en m³
type Pt = { annee: number; valeur: number };

export default function EauChart() {
  const [zones, setZones] = useState<string[]>(["Sénégal"]);
  const [categories, setCategories] = useState<string[]>(["TOTAL"]);
  const [indicateur, setIndicateur] = useState("Ventes d'eau");
  const [zone, setZone] = useState("Sénégal");
  const [categorie, setCategorie] = useState("Grands consommateurs");
  const [series, setSeries] = useState<Pt[]>([]);
  const [loading, setLoading] = useState(true);

  // La "Production d'eau" n'existe qu'en catégorie TOTAL : on réinitialise
  // la catégorie dans le handler (et non dans un effect) pour éviter un
  // setState en cascade dans le corps d'un effect.
  function changeIndicateur(next: string) {
    setIndicateur(next);
    if (next === "Production d'eau") setCategorie("TOTAL");
  }

  // Listes distinctes
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("eau_seneau")
        .select("zone,categorie,indicateur,annee")
        .order("annee", { ascending: false })
        .limit(400);
      const zs = new Set<string>();
      const cs = new Set<string>();
      (data || []).forEach((r: any) => {
        if (r.zone) zs.add(r.zone);
        if (r.categorie) cs.add(r.categorie);
      });
      const zoneList = [...zs].sort((a, b) => (a === "Sénégal" ? -1 : a.localeCompare(b)));
      const catList = [...cs].sort((a, b) => (a === "TOTAL" ? -1 : a.localeCompare(b)));
      setZones(zoneList);
      setCategories(catList);
      if (!catList.includes(categorie) && catList.length) setCategorie(catList[0]);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Charge la série annuelle indicateur × zone × catégorie
  // (déduplication par année : seen garde la 1re occurrence)
  useEffect(() => {
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("eau_seneau")
        .select("annee,valeur")
        .eq("indicateur", indicateur)
        .eq("zone", zone)
        .eq("categorie", categorie)
        .order("annee");
      const seen = new Set<number>();
      const pts: Pt[] = (data || [])
        .filter((r: any) => {
          if (r.valeur === null || r.valeur === undefined || seen.has(r.annee))
            return false;
          seen.add(r.annee);
          return true;
        })
        .map((r: any) => ({ annee: r.annee, valeur: Math.round(Number(r.valeur)) }));
      setSeries(pts);
      setLoading(false);
    })();
  }, [indicateur, zone, categorie]);

  const last = series[series.length - 1];
  const first = series[0];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <select
          value={indicateur}
          onChange={(e) => changeIndicateur(e.target.value)}
          className="text-sm bg-[#f5f5f0] border border-black/10 rounded-lg px-3 py-1.5 outline-none focus:border-[#00853f]"
        >
          <option>Production d&apos;eau</option>
          <option>Ventes d&apos;eau</option>
        </select>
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
        <select
          value={categorie}
          onChange={(e) => setCategorie(e.target.value)}
          className="text-sm bg-[#f5f5f0] border border-black/10 rounded-lg px-3 py-1.5 outline-none focus:border-[#00853f]"
        >
          {(indicateur === "Production d'eau"
            ? categories.filter((c) => c === "TOTAL")
            : categories
          ).map((c) => (
            <option key={c} value={c}>
              {c}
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
            <BarChart data={series} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
              <XAxis
                dataKey="annee"
                tick={AXIS_TICK} axisLine={false} tickLine={false}
                minTickGap={10}
              />
              <YAxis
                tickFormatter={(v) => fmtCompact(v)}
                tick={AXIS_TICK} axisLine={false} tickLine={false}
              />
              <Tooltip
                formatter={(v: any) => [`${fmt(v)} m³`, indicateur]}
                contentStyle={TOOLTIP_STYLE}
              />
              <Bar dataKey="valeur" radius={[4, 4, 0, 0]}>
                {series.map((_, i) => (
                  <Cell key={i} fill="url(#barGreen)" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {last && (
        <p className="mt-2 text-xs text-[#666]">
          {indicateur.toLowerCase()} — <strong>{zone}</strong>,{" "}
          <strong>{categorie.toLowerCase()}</strong> :{" "}
          <strong className="text-[#00853f]">{fmtCompact(last.valeur)} m³</strong> en {last.annee}
          {first && last && first.valeur
            ? (() => {
                const evo = (last.valeur / first.valeur - 1) * 100;
                return ` (soit ${evo >= 0 ? "+" : ""}${evo.toFixed(0).replace(".", ",")}% depuis ${first.annee})`;
              })()
            : ""}
        </p>
      )}
    </div>
  );
}
