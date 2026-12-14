// ============================================================
// InvestSN — Types partagés du module Assistant IA
// ============================================================

// Types de graphiques rendus côté client (Recharts / Leaflet)
export type ChartType =
  | "line" // courbe (séries temporelles)
  | "bar" // barres verticales
  | "bar_h" // barres horizontales (classements)
  | "area" // aires empilées (ex. commerce)
  | "pie" // donut (proportions)
  | "kpi" // cartes statistiques (chiffres clés)
  | "map"; // carte choroplèthe par région

// Templates d'interprétation (déterminent les métriques calculées)
export type TemplateType =
  | "trend" // évolution temporelle
  | "ranking" // classement (top, écart)
  | "distribution" // répartition / parts
  | "comparison" // comparaison / solde
  | "neutral"; // générique

// Une carte KPI (chiffre clé)
export interface Kpi {
  label: string;
  value: string; // valeur pré-formatée
  sub?: string;
  change?: string | null; // ex. "+6,2 %"
  changeLabel?: string; // ex. "croissance"
  negative?: boolean;
}

// Un point de donnée (forme flexible pour Recharts)
export type DataPoint = Record<string, string | number | null>;

// Métriques calculées pour l'interprétation (transmises au LLM Pass 2)
// Sac dynamique : nombres, chaînes, booléens, tableaux (parts), null.
export type Metrics = Record<string, unknown>;

// Métadonnées d'un résultat de fonction
export interface ResultMeta {
  unit?: string;
  source?: string;
  xKey?: string; // clé d'axe X (ex. "annee")
  yKeys?: string[]; // clés des séries (ex. ["exportations", "importations"])
  nameKey?: string; // clé du nom (ex. "name") pour pie/bar_h
  mapUnit?: string;
  [k: string]: unknown;
}

// Résultat renvoyé par une fonction de données
export interface DataResult {
  chartData: DataPoint[]; // prête pour Recharts
  dataByKey?: Record<string, number | null>; // pour map : { DAKAR: 123, ... }
  kpis: Kpi[];
  meta: ResultMeta;
}

// Un bloc de la réponse finale (rendu par ResponseBlock)
export interface ResponseBlock {
  title: string;
  chartType: ChartType;
  template: TemplateType;
  chartData: DataPoint[];
  dataByKey?: Record<string, number | null>;
  kpis: Kpi[];
  metrics: Metrics;
  interpretation: string;
  meta: ResultMeta;
}

// Payload final renvoyé au client
export interface IaResponse {
  type: "data" | "concept";
  intro?: string;
  text?: string; // type = concept
  blocks?: ResponseBlock[]; // type = data
}

// ---- Plan renvoyé par le LLM (Pass 1, validé par le schéma Zod de chain.ts) ----
export interface PlanBlock {
  title: string;
  dataFunction: string;
  params?: Record<string, unknown>; // optionnel : la route normalise avec `|| {}`
  chartType: ChartType;
  template: TemplateType;
  description?: string;
}

export interface LlmPlan {
  type: "data" | "concept";
  intro: string;
  langue?: string; // langue détectée de la question (ex: "français", "English")
  conceptText?: string;
  blocks?: PlanBlock[];
}
