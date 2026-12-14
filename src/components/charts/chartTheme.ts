// ============================================================
// InvestSN — Thème graphique partagé (Recharts)
// ------------------------------------------------------------
// Style "dashboard moderne" harmonisé avec l'identité de la
// plateforme (vert Sénégal, or, rouge drapeau sur fond beige) :
//   • grille douce horizontale uniquement
//   • axes épurés (pas de lignes d'axe ni de tirets)
//   • tooltip "carte" flottante (verre dépoli, ombre douce)
// Les DÉGRADÉS de barres/aires sont définis UNE FOIS pour tout
// le document dans layout.tsx (SVG global) et référencés via
// url(#id) : barGreen / barGreenH / areaGreen / areaRed.
// ============================================================

// Style de la carte tooltip (passé à contentStyle)
export const TOOLTIP_STYLE = {
  backgroundColor: "rgba(255, 255, 255, 0.96)",
  backdropFilter: "blur(8px)",
  border: "1px solid rgba(0, 0, 0, 0.06)",
  borderRadius: 12,
  boxShadow: "0 10px 30px rgba(17, 17, 17, 0.10)",
  fontSize: 12,
  padding: "8px 12px",
} as const;

// Curseur discret sous les barres/aires au survol
export const TOOLTIP_CURSOR = { fill: "rgba(0, 133, 63, 0.06)" } as const;

// Ticks d'axes : gris chaud, petite taille
export const AXIS_TICK = { fontSize: 11, fill: "#8a8a80" };
export const AXIS_TICK_SM = { fontSize: 10, fill: "#8a8a80" };

// Palette des séries multiples — harmonisée drapeau, avec un or
// foncé lisible sur fond blanc (le jaune pur #fdef42 est réservé
// aux accents UI, illisible en couleur de série)
export const CHART_PALETTE = [
  "#00853f", // vert Sénégal
  "#e0a800", // or lisible
  "#e31b23", // rouge Sénégal
  "#12b76a", // vert clair
  "#006e34", // vert foncé
  "#8a6d1a", // or foncé
];
