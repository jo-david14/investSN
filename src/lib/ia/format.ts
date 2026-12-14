// ============================================================
// InvestSN — Utilitaires de formatage des nombres/dates
// ============================================================

// Nombre entiers ou avec n décimales, format français (espace = milliers)
export const fmt = (n: number | null | undefined, digits = 0): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
};

// Format compact : 1 200 000 -> "1,2 M", 12 500 -> "12,5 K"
export const fmtCompact = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(".", ",") + " M";
  if (abs >= 1_000) return (n / 1_000).toFixed(0) + " K";
  return fmt(n);
};

// Format "milliards" (FCFA souvent en millions -> milliards)
export const fmtBillion = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return (n / 1_000_000).toFixed(1).replace(".", ",") + " B";
};

// Variation en pourcentage signée
export const fmtPct = (n: number | null | undefined, digits = 1): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return sign + n.toFixed(digits).replace(".", ",") + " %";
};

// Pourcentage simple
export const fmtPctRaw = (n: number | null | undefined, digits = 1): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return n.toFixed(digits).replace(".", ",") + " %";
};

// Capitaliser la première lettre
export const cap = (s: string): string =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

// Nettoyer un libellé (retirer un préfixe de type "A00 ", "B00 ")
export const cleanLabel = (s: string): string =>
  s ? s.replace(/^[A-Z]{1,3}\d{0,2}\s+/, "").trim() : s;
