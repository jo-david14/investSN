// ============================================================
// InvestSN — Templates d'interprétation (calcul déterministe)
// ------------------------------------------------------------
// Ces fonctions calculent des métriques OBJECTIVES à partir des
// données réelles (zéro hallucination). Les valeurs sont ensuite
// transmises au LLM (Pass 2) qui se contente de les reformuler
// en français naturel.
// ============================================================

import type { DataPoint, Metrics, ResultMeta, TemplateType } from "./types";
import { fmt, fmtCompact, fmtPct, fmtPctRaw } from "./format";

// Coerce une valeur en nombre (ou null)
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

// Somme de valeurs
const sum = (vals: (number | null)[]): number =>
  vals.reduce<number>((s, v) => s + (v ?? 0), 0);

// ============================================================
// Template : TREND (série temporelle)
// chartData : [{ annee, <yKey>: valeur, ... }]
// ============================================================
function trendMetrics(
  data: DataPoint[],
  meta: ResultMeta
): Metrics {
  const xKey = meta.xKey ?? "annee";
  const yKey = meta.yKeys?.[0] ?? "valeur";
  const unit = meta.unit ?? "";

  const series = data
    .map((d) => ({ x: d[xKey], y: num(d[yKey]) }))
    .filter((s) => s.y !== null) as { x: string | number; y: number }[];

  if (series.length === 0) return { vide: true };

  const first = series[0];
  const last = series[series.length - 1];
  const prev = series[series.length - 2] ?? last;

  const values = series.map((s) => s.y);
  const total = sum(values);
  const avg = total / values.length;
  const growthTotal = first.y ? ((last.y / first.y - 1) * 100) : null;
  const growthLast = prev.y ? ((last.y / prev.y - 1) * 100) : null;

  // min / max
  let minI = 0,
    maxI = 0;
  values.forEach((v, i) => {
    if (v < values[minI]) minI = i;
    if (v > values[maxI]) maxI = i;
  });

  // tendance globale (régression linéaire simplifiée : pente du premier/dernier)
  const tendance =
    growthTotal === null ? "n/d" : growthTotal > 5 ? "hausse" : growthTotal < -5 ? "baisse" : "stable";

  return {
    xKey,
    yKey,
    unit,
    nbPoints: series.length,
    firstX: String(first.x),
    firstY: fmt(first.y),
    firstYCompact: fmtCompact(first.y),
    lastX: String(last.x),
    lastY: fmt(last.y),
    lastYCompact: fmtCompact(last.y),
    croissanceTotale: growthTotal !== null ? Number(growthTotal.toFixed(1)) : null,
    croissanceTotaleFmtee: growthTotal !== null ? fmtPct(growthTotal) : "—",
    croissanceDerniere: growthLast !== null ? Number(growthLast.toFixed(1)) : null,
    croissanceDerniereFmtee: growthLast !== null ? fmtPct(growthLast) : "—",
    moyenne: fmt(avg),
    moyenneCompact: fmtCompact(avg),
    minX: String(series[minI].x),
    minY: fmt(values[minI]),
    maxX: String(series[maxI].x),
    maxY: fmt(values[maxI]),
    tendance,
  };
}

// ============================================================
// Template : RANKING (classement)
// chartData : [{ name, value }] (déjà trié desc si possible)
// ============================================================
function rankingMetrics(
  data: DataPoint[],
  meta: ResultMeta
): Metrics {
  const nameKey = meta.nameKey ?? "name";
  const yKey = meta.yKeys?.[0] ?? "value";
  const unit = meta.unit ?? "";

  const items = data
    .map((d) => ({ name: String(d[nameKey] ?? "—"), value: num(d[yKey]) }))
    .filter((s) => s.value !== null && s.value > 0) as {
    name: string;
    value: number;
  }[];

  if (items.length === 0) return { vide: true };

  items.sort((a, b) => b.value - a.value);
  const total = sum(items.map((i) => i.value));
  const top = items[0];
  const second = items[1] ?? items[0];
  const top3 = sum(items.slice(0, 3).map((i) => i.value));
  const gap = top.value - second.value;
  const topShare = total ? (top.value / total) * 100 : 0;
  const top3Share = total ? (top3 / total) * 100 : 0;

  return {
    nameKey,
    yKey,
    unit,
    nbItems: items.length,
    topName: top.name,
    topValue: fmt(top.value),
    topValueCompact: fmtCompact(top.value),
    secondName: second.name,
    secondValue: fmt(second.value),
    ecartTopSecond: fmt(gap),
    ecartTopSecondPct: second.value
      ? Number(((gap / second.value) * 100).toFixed(0))
      : null,
    partTop: fmtPctRaw(topShare),
    partTop3: fmtPctRaw(top3Share),
    total: fmt(total),
    totalCompact: fmtCompact(total),
    autresParts: items.slice(0, 5).map((i) => ({
      name: i.name,
      value: fmt(i.value),
      part: fmtPctRaw(total ? (i.value / total) * 100 : 0),
    })),
  };
}

// ============================================================
// Template : DISTRIBUTION (répartition en parts)
// chartData : [{ name, value, part? }]
// ============================================================
function distributionMetrics(
  data: DataPoint[],
  meta: ResultMeta
): Metrics {
  const nameKey = meta.nameKey ?? "name";
  const yKey = meta.yKeys?.[0] ?? "value";
  const unit = meta.unit ?? "";

  const items = data
    .map((d) => ({
      name: String(d[nameKey] ?? "—"),
      value: num(d[yKey]),
      part: num(d["part"]),
    }))
    .filter((s) => s.value !== null) as {
    name: string;
    value: number;
    part: number | null;
  }[];

  if (items.length === 0) return { vide: true };

  items.sort((a, b) => b.value - a.value);
  const total = sum(items.map((i) => i.value));
  const dom = items[0];

  return {
    nameKey,
    unit,
    nbParts: items.length,
    dominantName: dom.name,
    dominantValue: fmt(dom.value),
    dominantPart: dom.part !== null ? fmtPctRaw(dom.part) : fmtPctRaw(total ? (dom.value / total) * 100 : 0),
    total: fmt(total),
    totalCompact: fmtCompact(total),
    parts: items.map((i) => ({
      name: i.name,
      value: fmt(i.value),
      part: i.part !== null ? fmtPctRaw(i.part) : fmtPctRaw(total ? (i.value / total) * 100 : 0),
    })),
  };
}

// ============================================================
// Template : COMPARISON (comparaison de séries / solde)
// chartData : [{ x, <yKey1>, <yKey2>, balance?, couverture? }]
// ============================================================
function comparisonMetrics(
  data: DataPoint[],
  meta: ResultMeta
): Metrics {
  const xKey = meta.xKey ?? "annee";
  const yKeys = meta.yKeys ?? [];
  const unit = meta.unit ?? "";

  if (data.length === 0) return { vide: true };
  const last = data[data.length - 1];

  const out: Metrics = { xKey, unit, lastX: String(last[xKey] ?? "") };

  // Valeurs de chaque série sur la dernière année
  for (const k of yKeys) {
    out[`last_${k}`] = fmt(num(last[k]) ?? 0);
    out[`last_${k}_compact`] = fmtCompact(num(last[k]) ?? 0);
  }

  // Solde entre les 2 premières séries (ex. export - import)
  if (yKeys.length >= 2) {
    const [a, b] = yKeys;
    const va = num(last[a]) ?? 0;
    const vb = num(last[b]) ?? 0;
    const solde = va - vb;
    const ratio = vb ? (va / vb) * 100 : 0;
    out.serieA = a;
    out.serieB = b;
    out.solde = fmt(solde);
    out.soldeCompact = fmtCompact(solde);
    out.soldeSigne = solde >= 0 ? "positif" : "négatif";
    out.ratioPct = fmtPctRaw(ratio);
    // évolution du solde sur la période (premier vs dernier)
    const first = data[0];
    const soldeFirst =
      (num(first[a]) ?? 0) - (num(first[b]) ?? 0);
    out.evolutionSolde =
      soldeFirst !== 0
        ? fmtPct(((solde - soldeFirst) / Math.abs(soldeFirst)) * 100)
        : "—";
  }

  // Si balance/couverture déjà calculés par la fonction
  if ("balance" in last) out.balanceDerniere = fmt(num(last.balance) ?? 0);
  if ("couverture" in last)
    out.couvertureDerniere = fmtPctRaw(num(last.couverture) ?? 0);

  return out;
}

// ============================================================
// Template : NEUTRAL (chiffres clés génériques / séries de taux)
// Idéal pour une série de "taux" (ex. inflation YoY) : on évite
// le "total" (sans sens pour des %) au profit de dernier/moyenne/min/max.
// ============================================================
function neutralMetrics(data: DataPoint[], meta: ResultMeta): Metrics {
  const yKey = meta.yKeys?.[0] ?? "valeur";
  const xKey = meta.xKey;
  const pts = data
    .map((d) => ({ x: xKey ? d[xKey] : null, y: num(d[yKey]) }))
    .filter((p) => p.y !== null) as { x: string | number | null; y: number }[];
  if (pts.length === 0) return { vide: true, nbItems: data.length };
  const vals = pts.map((p) => p.y);
  const total = sum(vals);
  const avg = total / vals.length;
  let minI = 0,
    maxI = 0;
  vals.forEach((v, i) => {
    if (v < vals[minI]) minI = i;
    if (v > vals[maxI]) maxI = i;
  });
  const first = pts[0];
  const last = pts[pts.length - 1];
  return {
    unit: meta.unit,
    xKey,
    yKey,
    nbPoints: pts.length,
    premierX: first.x !== null ? String(first.x) : null,
    premierY: fmt(first.y),
    dernierX: last.x !== null ? String(last.x) : null,
    dernierY: fmt(last.y),
    moyenne: fmt(avg),
    moyenneCompact: fmtCompact(avg),
    min: fmt(vals[minI]),
    minX: pts[minI].x !== null ? String(pts[minI].x) : null,
    max: fmt(vals[maxI]),
    maxX: pts[maxI].x !== null ? String(pts[maxI].x) : null,
  };
}

// Dispatcheur principal
export function computeMetrics(
  template: TemplateType,
  data: DataPoint[],
  meta: ResultMeta
): Metrics {
  switch (template) {
    case "trend":
      return trendMetrics(data, meta);
    case "ranking":
      return rankingMetrics(data, meta);
    case "distribution":
      return distributionMetrics(data, meta);
    case "comparison":
      return comparisonMetrics(data, meta);
    case "neutral":
    default:
      return neutralMetrics(data, meta);
  }
}
