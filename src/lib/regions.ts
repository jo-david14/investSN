// ============================================================
// Constantes régionales partagées (page /regions + carte Leaflet)
// ------------------------------------------------------------
// La carte Leaflet lit le GeoJSON public (noms avec accents,
// ex. "Kédougou") tandis que Supabase stocke des codes majuscules
// sans accents (ex. "KEDOUGOU"). Ces tables de correspondance
// font le pont entre les deux mondes.
// ============================================================

// Nom GeoJSON (propriété adm1_name) → code région en base
export const GEOJSON_TO_DB: Record<string, string> = {
  "Dakar": "DAKAR",
  "Diourbel": "DIOURBEL",
  "Fatick": "FATICK",
  "Kaffrine": "KAFFRINE",
  "Kaolack": "KAOLACK",
  "Kédougou": "KEDOUGOU",
  "Kolda": "KOLDA",
  "Louga": "LOUGA",
  "Matam": "MATAM",
  "Saint-Louis": "SAINT-LOUIS",
  "Sédhiou": "SEDHIOU",
  "Tambacounda": "TAMBACOUNDA",
  "Thiès": "THIES",
  "Ziguinchor": "ZIGUINCHOR",
};

// Sens inverse : code base → nom GeoJSON (dérivé automatiquement)
export const DB_TO_GEOJSON: Record<string, string> = Object.entries(
  GEOJSON_TO_DB
).reduce((acc, [geo, db]) => {
  acc[db] = geo;
  return acc;
}, {} as Record<string, string>);

// Cultures proposées dans le filtre "Agriculture" de /regions
export const CULTURES = [
  "arachide",
  "riz",
  "mil",
  "maïs",
  "niébé",
  "manioc",
  "sorgho",
  "fonio",
  "pastèque",
  "sésame",
];

// Types de pêche (valeurs attendues par la table peche_regions)
export const TYPES_PECHE = [
  "pêche artisanale",
  "pêche industrielle",
  "pêche continentale",
  "aquaculture",
];

// Tranches d'âge du filtre "Emploi" (TOTAL = tous âges)
export const TRANCHES_AGE = [
  "15-24 ans",
  "25-34 ans",
  "35-59 ans",
  "60 ans et plus",
  "TOTAL",
];
