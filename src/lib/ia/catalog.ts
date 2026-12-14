// ============================================================
// InvestSN — Catalogue des fonctions exposées au LLM
// ------------------------------------------------------------
// Source unique de vérité : ce catalogue alimente le prompt
// système (buildCatalogText), l'enum du schéma Zod de Pass 1
// (chain.ts) et la validation côté route (getEntry).
// ============================================================

import type { ChartType, TemplateType } from "./types";

export const CHART_TYPES: ChartType[] = [
  "line",
  "bar",
  "bar_h",
  "area",
  "pie",
  "kpi",
  "map",
];

export const TEMPLATE_TYPES: TemplateType[] = [
  "trend",
  "ranking",
  "distribution",
  "comparison",
  "neutral",
];

export interface CatalogEntry {
  name: string;
  description: string; // ce que la fonction renvoie
  params: string; // description des paramètres acceptés
  defaultChart: ChartType;
  defaultTemplate: TemplateType;
  supportsMap?: boolean; // pertinent pour une carte par région
}

// Liste ordonnée — l'ordre aide le modèle à balayer les domaines.
export const FUNCTION_CATALOG: CatalogEntry[] = [
  {
    name: "pib_evolution",
    description:
      "Évolution annuelle du PIB du Sénégal (en millions de FCFA, base 2014) et taux de croissance d'une année sur l'autre, de 2014 à aujourd'hui.",
    params:
      "Aucun paramètre obligatoire. Optionnel : { annee_min?: number }.",
    defaultChart: "bar",
    defaultTemplate: "trend",
  },
  {
    name: "pib_structure",
    description:
      "Structure de l'économie : valeur ajoutée par branche (27 branches) ou agrégée en 3 secteurs (primaire, secondaire, tertiaire), pour l'année la plus récente disponible.",
    params:
      "{ groupBy?: 'secteur' | 'branche' } — 'secteur' (défaut) donne 3 grands secteurs ; 'branche' donne le détail complet.",
    defaultChart: "pie",
    defaultTemplate: "distribution",
  },
  {
    name: "fiscalite",
    description:
      "Impôts sur les produits, subventions et taux de pression fiscale (% du PIB) par année.",
    params: "Aucun paramètre.",
    defaultChart: "line",
    defaultTemplate: "trend",
  },
  {
    name: "commerce_annuel",
    description:
      "Commerce extérieur agrégé par année : exportations, importations, balance commerciale et taux de couverture (en millions de FCFA).",
    params: "Aucun paramètre.",
    defaultChart: "area",
    defaultTemplate: "comparison",
  },
  {
    name: "commerce_top_pays",
    description:
      "Classement des principaux pays partenaires commerciaux (clients ou fournisseurs) pour une année donnée.",
    params:
      "{ flux?: 'Exportations' | 'Importations', annee?: number, limit?: number } — défaut : Exportations, dernière année, 10 pays.",
    defaultChart: "bar_h",
    defaultTemplate: "ranking",
  },
  {
    name: "commerce_top_produits",
    description:
      "Classement des principaux produits importés ou exportés (en volume, tonnes) pour une année donnée.",
    params:
      "{ flux?: 'Exportations' | 'Importations', annee?: number, limit?: number } — défaut : Exportations, dernière année, 8 produits.",
    defaultChart: "bar_h",
    defaultTemplate: "ranking",
  },
  {
    name: "emploi_regions",
    description:
      "Taux d'emploi ou de chômage par région du Sénégal, ventilables par sexe et tranche d'âge.",
    params:
      "{ indicateur?: 'emploi' | 'chomage', annee?: number, sexe?: 'Homme' | 'Femme' | 'TOTAL', tranche_age?: string } — défaut : chomage, dernière année, TOTAL.",
    defaultChart: "map",
    defaultTemplate: "ranking",
    supportsMap: true,
  },
  {
    name: "agriculture_regions",
    description:
      "Production ou superficie agricole par région, pour une culture donnée (arachide, riz, mil, maïs, etc.).",
    params:
      "{ culture?: string, indicateur?: 'production' | 'superficie', annee?: number } — défaut : arachide, production, dernière année.",
    defaultChart: "map",
    defaultTemplate: "ranking",
    supportsMap: true,
  },
  {
    name: "agriculture_nationale",
    description:
      "Production nationale (en tonnes) d'une culture horticole ou céréalière (oignon, riz, mangue, mil...) au fil des années.",
    params:
      "{ culture?: string } — par défaut renvoie les principales cultures de la dernière année.",
    defaultChart: "bar",
    defaultTemplate: "trend",
  },
  {
    name: "elevage",
    description:
      "Effectifs du cheptel (bovins, ovins, caprins, volailles...) et productions animales (viande, lait, œufs).",
    params:
      "{ indicateur?: 'Effectifs' | 'Viande' | 'Lait' | 'Œufs', annee?: number } — défaut : Effectifs, dernière année.",
    defaultChart: "bar",
    defaultTemplate: "comparison",
  },
  {
    name: "peche",
    description:
      "Captures halieutiques nationales par type de pêche (artisanale, industrielle, continentale, aquaculture) et espèces (poissons, crustacés...).",
    params:
      "{ mesure?: 'Quantité' | 'Valeur commerciale estimée', annee?: number } — défaut : Quantité, dernière année.",
    defaultChart: "bar_h",
    defaultTemplate: "ranking",
  },
  {
    name: "mines",
    description:
      "Production ou exportation minière (or, phosphates, acide phosphorique, ciment...) en volume et valeur.",
    params:
      "{ indicateur?: 'Production' | 'Exportation', matiere?: string, annee?: number } — défaut : Production, dernière année.",
    defaultChart: "bar",
    defaultTemplate: "trend",
  },
  {
    name: "gaz_naturel",
    description:
      "Production mensuelle de gaz naturel (en millions de pieds cubes) sur la période disponible.",
    params: "Aucun paramètre.",
    defaultChart: "line",
    defaultTemplate: "trend",
  },
  {
    name: "regions_info",
    description:
      "Présentation et métadonnées des 14 régions du Sénégal (chefs-lieux, monuments, specialités). Utile quand l'utilisateur demande une vue d'ensemble des régions.",
    params: "Aucun paramètre.",
    defaultChart: "kpi",
    defaultTemplate: "neutral",
  },
  {
    name: "inflation_ihpc",
    description:
      "Taux d'inflation (IHPC) : évolution mensuelle du glissement annuel (variation des prix sur 12 mois, en %), par zone (Sénégal, Dakar, Diourbel, Kaolack, Kolda, Saint-Louis, Thiès) et par poste de dépense (panier global, alimentation, transport, logement, santé...). ATTENTION : renvoie UNE seule série (une zone × un produit) par appel — pour comparer plusieurs zones, rappelle le tool avec une autre zone.",
    params:
      "{ zone?: string (défaut 'Sénégal'), produit?: string (défaut 'INDICE GLOBAL' = panier complet) }",
    defaultChart: "line",
    defaultTemplate: "neutral",
  },
  {
    name: "prix_industriels_ippi",
    description:
      "Indice des prix de production industrielle (IPPI, base 100) : évolution MENSUELLE des prix à la production pour UN secteur à la fois (agro-alimentaire, textile, chimie, hydrocarbures, métallurgie, électricité/gaz/eau...). Renvoie une série temporelle {mois, indice} — ce n'est PAS un classement entre secteurs. Données nationales.",
    params:
      "{ secteur?: string — DÉTECTE le secteur demandé dans la question et passe-le. Exemples : 'alimentaire', 'textile', 'chimie', 'hydrocarbures', 'métallurgie', 'matériaux minéraux', 'électricité', 'eau', ou 'ensemble' (défaut = toute l'industrie). La correspondance est tolérante : un mot-clé suffit (ex. 'alimentaire' → Produits alimentaires). }",
    defaultChart: "line",
    defaultTemplate: "trend",
  },
  {
    name: "eau_seneau",
    description:
      "Production et ventes d'eau potable (SENEAU, en m³) par région et catégorie d'abonnés. Les 'Grands consommateurs' représentent la demande industrielle/commerciale (proxy d'activité économique). Données annuelles 2015-2025.",
    params:
      "{ indicateur?: 'Ventes d''eau' | 'Production d''eau' (défaut Ventes), zone?: string (défaut 'Sénégal'), categorie?: string (défaut 'Grands consommateurs' pour les ventes ; la Production n''existe qu''en catégorie TOTAL) }",
    defaultChart: "bar",
    defaultTemplate: "trend",
  },
];

// Accès rapide
const byName = new Map(FUNCTION_CATALOG.map((f) => [f.name, f]));
export const getEntry = (name: string): CatalogEntry | undefined =>
  byName.get(name);

// Construit le texte du catalogue pour le prompt système
export function buildCatalogText(): string {
  const lines = FUNCTION_CATALOG.map((f, i) => {
    const map = f.supportsMap ? " (carte possible)" : "";
    return `${i + 1}. ${f.name}${map}
   - Rôle : ${f.description}
   - Paramètres : ${f.params}
   - Graphique conseillé : ${f.defaultChart} | Template conseillé : ${f.defaultTemplate}`;
  });
  return lines.join("\n\n");
}

// NOTE : l'ancien PLAN_RESPONSE_SCHEMA (JSON Schema pour l'API
// Gemini) a été supprimé lors de la migration LangChain — la
// sortie de la Pass 1 est désormais contrainte par le schéma
// Zod PlanSchema défini dans ./chain.ts.
