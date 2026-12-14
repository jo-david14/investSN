// ============================================================
// InvestSN — Fonctions de données (interrogent Supabase)
// ------------------------------------------------------------
// Chaque fonction :
//   - interroge Supabase (lecture seule, via RLS anon)
//   - met en forme les données pour Recharts (chartData)
//   - calcule les KPI affichables
//   - renseigne meta (xKey, yKeys, nameKey, unit...) pour que
//     les templates d'interprétation puissent calculer les métriques
// ============================================================

import { getSupabaseServer } from "../supabase-server";
import type { DataResult, DataPoint, Kpi } from "./types";
import {
  fmtCompact,
  fmtBillion,
  fmtPct,
  fmtPctRaw,
  cleanLabel,
  cap,
} from "./format";

const M_FCFA = "millions FCFA";
const SOURCE_COMPTES = "ANSD — Comptes nationaux";
const SOURCE_COMMERCE = "ANSD — Commerce extérieur";
const SOURCE_AGRI = "ANSD — Agriculture";
const SOURCE_EMPLOI = "ANSD — Emploi";
const SOURCE_PECHE = "ANSD — Pêche";
const SOURCE_MINES = "ANSD — Mines & énergie";

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

// ---- Mapping code région -> nom lisible (mis en cache) ----
let _regionNames: Record<string, string> | null = null;
async function regionNames(): Promise<Record<string, string>> {
  if (_regionNames) return _regionNames;
  const sb = getSupabaseServer();
  const { data } = await sb.from("regions").select("code,nom");
  const map: Record<string, string> = {};
  (data || []).forEach((r: any) => {
    map[r.code] = r.nom || cap(String(r.code ?? "").toLowerCase());
  });
  _regionNames = map;
  return map;
}

// Année la plus récente disponible pour une table/colonne
async function latestYear(
  table: string,
  col = "annee"
): Promise<number | null> {
  const sb = getSupabaseServer();
  const { data } = await sb
    .from(table)
    .select(col)
    .order(col, { ascending: false })
    .limit(1);
  const v = data && data[0] ? num((data[0] as any)[col]) : null;
  return v;
}

// ============================================================
// 1. PIB — Évolution
// ============================================================
async function pibEvolution(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const anneeMin = num(params.annee_min) ?? 2014;
  const { data } = await sb
    .from("pib")
    .select("annee,valeur")
    .eq("base", "Base 2014")
    .eq("composante", "PRODUIT INTERIEUR BRUT")
    .gte("annee", anneeMin)
    .order("annee");

  const byYear: Record<number, number> = {};
  (data || []).forEach((r: any) => {
    if (r.valeur === null || r.valeur === undefined) return;
    if (!(r.annee in byYear)) byYear[r.annee] = r.valeur;
  });
  const years = Object.keys(byYear).map(Number).sort();
  const chartData: DataPoint[] = years.map((y, i) => ({
    annee: y,
    pib: byYear[y],
    croissance:
      i > 0
        ? Number((((byYear[y] / byYear[years[i - 1]]) - 1) * 100).toFixed(1))
        : null,
  }));

  const last = chartData[chartData.length - 1];
  const first = chartData[0];
  const moy =
    last && first && (first.pib as number)
      ? (((last.pib as number) / (first.pib as number) - 1) * 100)
      : null;

  const kpis: Kpi[] = [];
  if (last) {
    kpis.push({
      label: `PIB ${last.annee}`,
      value: fmtBillion(last.pib as number),
      sub: "M FCFA",
      change:
        last.croissance !== null
          ? fmtPctRaw(Number(last.croissance))
          : null,
      changeLabel: "croissance",
    });
    if (moy !== null)
      kpis.push({
        label: "Depuis " + first?.annee,
        value: fmtPct(moy),
        sub: "croissance moy.",
      });
  }

  return {
    chartData,
    kpis,
    meta: { unit: M_FCFA, xKey: "annee", yKeys: ["pib"], source: SOURCE_COMPTES },
  };
}

// ============================================================
// 2. PIB — Structure (secteurs ou branches)
// ============================================================
async function pibStructure(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const groupBy = params.groupBy === "branche" ? "branche" : "secteur";

  const vaRes = await sb
    .from("pib")
    .select("annee,valeur")
    .eq("composante", "VALEUR AJOUTEE TOTALE")
    .not("valeur", "is", null)
    .order("annee", { ascending: false })
    .limit(1);
  const latest = vaRes.data && vaRes.data[0] ? (vaRes.data[0] as any) : null;
  const annee = latest?.annee ?? 2023;
  const vaTotale = num(latest?.valeur) ?? 0;

  const brRes = await sb
    .from("pib")
    .select("composante,code_branche,valeur")
    .not("code_branche", "is", null)
    .eq("annee", annee);
  const seen = new Set<string>();
  const branches = (brRes.data || [])
    .filter((r: any) => {
      if (r.valeur === null || seen.has(r.code_branche)) return false;
      seen.add(r.code_branche);
      return true;
    })
    .map((r: any) => ({
      code: r.code_branche,
      name: cleanLabel(r.composante),
      value: Math.round(r.valeur),
    })) as { code: string; name: string; value: number }[];

  let chartData: DataPoint[];
  if (groupBy === "secteur") {
    const PRIMAIRE = ["A00", "B00", "C00", "D00"];
    const SECONDAIRE = ["E00", "F00", "G00", "H00", "I00", "J00", "K00", "L00", "M00"];
    let p = 0, s = 0, t = 0;
    branches.forEach((b) => {
      if (PRIMAIRE.includes(b.code)) p += b.value;
      else if (SECONDAIRE.includes(b.code)) s += b.value;
      else t += b.value;
    });
    chartData = [
      { name: "Secteur primaire", value: p, part: Number(((p / vaTotale) * 100).toFixed(1)) },
      { name: "Secteur secondaire", value: s, part: Number(((s / vaTotale) * 100).toFixed(1)) },
      { name: "Secteur tertiaire", value: t, part: Number(((t / vaTotale) * 100).toFixed(1)) },
    ];
  } else {
    branches.sort((a, b) => b.value - a.value);
    chartData = branches.slice(0, 12).map((b) => ({
      name: b.name,
      value: b.value,
      part: Number(((b.value / vaTotale) * 100).toFixed(1)),
    }));
  }

  const kpis: Kpi[] = [
    { label: `Valeur ajoutée ${annee}`, value: fmtBillion(vaTotale), sub: "M FCFA" },
    { label: "Branches", value: String(branches.length), sub: "secteurs d'activité" },
  ];

  return {
    chartData,
    kpis,
    meta: {
      unit: M_FCFA,
      nameKey: "name",
      yKeys: ["value"],
      source: SOURCE_COMPTES,
      groupBy,
      annee,
    },
  };
}

// ============================================================
// 3. Fiscalité
// ============================================================
async function fiscalite(_params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const [fisRes, pibRes] = await Promise.all([
    sb
      .from("pib")
      .select("composante,annee,valeur")
      .in("composante", [
        "Impôts sur les produits",
        "Subventions sur les produits",
        "TAXES NETTES SUR LES PRODUITS",
      ])
      .order("annee"),
    sb
      .from("pib")
      .select("annee,valeur")
      .eq("composante", "PRODUIT INTERIEUR BRUT")
      .order("annee"),
  ]);

  const pibMap: Record<number, number> = {};
  (pibRes.data || []).forEach((r: any) => {
    if (r.valeur !== null && !(r.annee in pibMap)) pibMap[r.annee] = r.valeur;
  });

  const byYear: Record<number, any> = {};
  (fisRes.data || []).forEach((r: any) => {
    if (r.valeur === null) return;
    if (!byYear[r.annee])
      byYear[r.annee] = { annee: r.annee, impots: 0, subventions: 0 };
    if (r.composante === "Impôts sur les produits")
      byYear[r.annee].impots = r.valeur;
    else if (r.composante === "Subventions sur les produits")
      byYear[r.annee].subventions = Math.abs(r.valeur);
  });
  Object.values(byYear).forEach((d: any) => {
    d.pression = pibMap[d.annee]
      ? Number(((d.impots / pibMap[d.annee]) * 100).toFixed(1))
      : null;
  });

  const chartData: DataPoint[] = Object.values(byYear)
    .sort((a: any, b: any) => a.annee - b.annee)
    .map((d: any) => ({
      annee: d.annee,
      pression: d.pression,
      impots: Math.round(d.impots),
      subventions: Math.round(d.subventions),
    }));

  const last = chartData[chartData.length - 1] as any;
  const kpis: Kpi[] = last
    ? [
        { label: `Pression fiscale ${last.annee}`, value: fmtPctRaw(last.pression), sub: "du PIB" },
        { label: "Impôts sur produits", value: fmtCompact(last.impots), sub: "M FCFA" },
        { label: "Subventions", value: fmtCompact(last.subventions), sub: "M FCFA" },
      ]
    : [];

  return {
    chartData,
    kpis,
    meta: { unit: "%", xKey: "annee", yKeys: ["pression"], source: SOURCE_COMPTES },
  };
}

// ============================================================
// 4. Commerce extérieur agrégé par année
// ============================================================
async function commerceAnnuel(_params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const byYear: Record<number, { exp: number; imp: number }> = {};
  let offset = 0;
  let hasMore = true;
  while (hasMore) {
    const chunk = await sb
      .from("commerce_pays")
      .select("flux,annee,valeur")
      .range(offset, offset + 999);
    (chunk.data || []).forEach((r: any) => {
      if (!byYear[r.annee]) byYear[r.annee] = { exp: 0, imp: 0 };
      if (r.flux === "Exportations") byYear[r.annee].exp += r.valeur ?? 0;
      else byYear[r.annee].imp += r.valeur ?? 0;
    });
    hasMore = (chunk.data || []).length === 1000;
    offset += 1000;
  }
  const chartData: DataPoint[] = Object.keys(byYear)
    .map(Number)
    .sort()
    .map((y) => {
      const exp = Math.round(byYear[y].exp);
      const imp = Math.round(byYear[y].imp);
      return {
        annee: y,
        exportations: exp,
        importations: imp,
        balance: exp - imp,
        couverture: imp ? Math.round((exp / imp) * 100) : 0,
      };
    });

  const last = chartData[chartData.length - 1] as any;
  const kpis: Kpi[] = last
    ? [
        { label: `Exportations ${last.annee}`, value: fmtCompact(last.exportations), sub: "M FCFA" },
        { label: `Importations ${last.annee}`, value: fmtCompact(last.importations), sub: "M FCFA" },
        { label: "Balance", value: fmtCompact(last.balance), sub: "M FCFA", negative: last.balance < 0 },
        { label: "Taux de couverture", value: fmtPctRaw(last.couverture), sub: "exp/imp" },
      ]
    : [];

  return {
    chartData,
    kpis,
    meta: {
      unit: M_FCFA,
      xKey: "annee",
      yKeys: ["exportations", "importations"],
      source: SOURCE_COMMERCE,
    },
  };
}

// ============================================================
// 5 & 6. Top pays / Top produits (générique)
// ============================================================
async function commerceTop(
  params: Record<string, any>,
  table: "commerce_pays" | "commerce_produit"
): Promise<DataResult> {
  const sb = getSupabaseServer();
  const flux = params.flux === "Importations" ? "Importations" : "Exportations";
  const limit = Math.min(Math.max(num(params.limit) ?? (table === "commerce_pays" ? 10 : 8), 3), 15);
  const labelCol = table === "commerce_pays" ? "pays" : "produit";
  const anneeTarget = num(params.annee) ?? (await latestYear(table)) ?? 2024;

  const { data } = await sb
    .from(table)
    .select(`${labelCol},valeur`)
    .eq("flux", flux)
    .eq("annee", anneeTarget)
    .order("valeur", { ascending: false })
    .limit(limit);

  const chartData: DataPoint[] = (data || [])
    .filter((r: any) => r.valeur !== null && r.valeur > 0)
    .map((r: any) => ({
      name:
        table === "commerce_produit"
          ? cleanLabel(String(r[labelCol])).slice(0, 30)
          : String(r[labelCol]),
      value: Math.round(r.valeur),
    }));

  const unit = table === "commerce_produit" ? "tonnes" : M_FCFA;
  const top = chartData[0] as any;
  const kpis: Kpi[] = [];
  if (top)
    kpis.push({
      label: "N°1",
      value: top.name,
      sub: fmtCompact(top.value) + (table === "commerce_pays" ? " M FCFA" : " t"),
    });
  kpis.push({ label: "Année", value: String(anneeTarget), sub: flux.toLowerCase() });
  kpis.push({ label: "Positions", value: String(chartData.length), sub: "affichées" });

  return {
    chartData,
    kpis,
    meta: { unit, nameKey: "name", yKeys: ["value"], source: SOURCE_COMMERCE, annee: anneeTarget },
  };
}

// ============================================================
// 7. Emploi par région (carte possible)
// ============================================================
async function emploiRegions(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const indicateur = params.indicateur === "emploi" ? "emploi" : "chomage";
  const anneeTarget = num(params.annee) ?? (await latestYear("emploi_regions")) ?? 2023;
  const sexe = params.sexe ?? "TOTAL";
  const tranche = params.tranche_age ?? "TOTAL";

  const { data } = await sb
    .from("emploi_regions")
    .select("region,valeur")
    .eq("indicateur", indicateur)
    .eq("annee", anneeTarget)
    .eq("sexe", sexe)
    .eq("tranche_age", tranche)
    .not("valeur", "is", null);

  const names = await regionNames();
  const dataByKey: Record<string, number | null> = {};
  (data || []).forEach((r: any) => {
    // On ne garde que les 14 vraies régions (exclut l'agrégat national "SENEGAL")
    if (names[r.region] && !(r.region in dataByKey))
      dataByKey[r.region] = r.valeur;
  });

  const chartData: DataPoint[] = Object.keys(dataByKey)
    .map((code) => ({
      region: code,
      name: names[code] || cap(code.toLowerCase()),
      value: num(dataByKey[code]),
    }))
    .filter((d) => d.value !== null)
    .sort((a, b) => (b.value as number) - (a.value as number)) as DataPoint[];

  const top = chartData[0] as any;
  const kpis: Kpi[] = [
    {
      label: "Indicateur",
      value: indicateur === "chomage" ? "Chômage" : "Emploi",
      sub: `${sexe}, ${anneeTarget}`,
    },
    ...(top
      ? [{ label: "Région la plus touchée", value: top.name, sub: fmtPctRaw(top.value) }]
      : []),
  ];

  return {
    chartData,
    dataByKey,
    kpis,
    meta: {
      unit: "%",
      nameKey: "name",
      yKeys: ["value"],
      source: SOURCE_EMPLOI,
      annee: anneeTarget,
      indicateur,
      mapUnit: "%",
    },
  };
}

// ============================================================
// 8. Agriculture par région (carte possible)
// ============================================================
async function agricultureRegions(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const indicateur = params.indicateur === "superficie" ? "superficie" : "production";
  const culture = String(params.culture ?? "arachide").toLowerCase();
  const anneeTarget =
    num(params.annee) ?? (await latestYear("agriculture_regions")) ?? 2023;

  const { data } = await sb
    .from("agriculture_regions")
    .select("region,valeur,unite")
    .eq("indicateur", indicateur)
    .eq("culture", culture)
    .eq("annee", anneeTarget)
    .not("valeur", "is", null);

  const names = await regionNames();
  const dataByKey: Record<string, number | null> = {};
  let unit = indicateur === "production" ? "tonnes" : "hectares";
  (data || []).forEach((r: any) => {
    // On ne garde que les 14 vraies régions (exclut l'agrégat national)
    if (names[r.region] && !(r.region in dataByKey))
      dataByKey[r.region] = r.valeur;
    if (r.unite) unit = r.unite;
  });

  const chartData: DataPoint[] = Object.keys(dataByKey)
    .map((code) => ({
      region: code,
      name: names[code] || cap(code.toLowerCase()),
      value: num(dataByKey[code]),
    }))
    .filter((d) => d.value !== null)
    .sort((a, b) => (b.value as number) - (a.value as number)) as DataPoint[];

  const top = chartData[0] as any;
  const kpis: Kpi[] = [
    { label: cap(culture), value: cap(indicateur), sub: `${anneeTarget} · ${unit}` },
    ...(top
      ? [{ label: "Région championne", value: top.name, sub: fmtCompact(top.value) + " " + unit }]
      : []),
  ];

  return {
    chartData,
    dataByKey,
    kpis,
    meta: {
      unit,
      nameKey: "name",
      yKeys: ["value"],
      source: SOURCE_AGRI,
      annee: anneeTarget,
      culture,
      mapUnit: unit,
    },
  };
}

// ============================================================
// 9. Agriculture nationale (série temporelle d'une culture OU top de l'année)
// ============================================================
async function agricultureNationale(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const culture = params.culture ? String(params.culture) : null;

  if (culture) {
    const { data } = await sb
      .from("agriculture_nationale")
      .select("annee,valeur")
      .eq("culture", culture)
      .order("annee");
    const chartData: DataPoint[] = (data || [])
      .filter((r: any) => r.valeur !== null)
      .map((r: any) => ({ annee: r.annee, valeur: r.valeur }));
    const last = chartData[chartData.length - 1] as any;
    return {
      chartData,
      kpis: last
        ? [{ label: `${cap(culture)} ${last.annee}`, value: fmtCompact(last.valeur), sub: "tonnes" }]
        : [],
      meta: { unit: "tonnes", xKey: "annee", yKeys: ["valeur"], source: SOURCE_AGRI, culture },
    };
  }

  // Pas de culture : top de la dernière année
  const anneeTarget = (await latestYear("agriculture_nationale")) ?? 2024;
  const { data } = await sb
    .from("agriculture_nationale")
    .select("culture,valeur")
    .eq("annee", anneeTarget)
    .order("valeur", { ascending: false })
    .limit(10);
  const chartData: DataPoint[] = (data || [])
    .filter(
      (r: any) => r.valeur !== null && !String(r.culture).toUpperCase().includes("TOTAL")
    )
    .map((r: any) => ({ name: cap(String(r.culture).toLowerCase()), value: Math.round(r.valeur) }));
  return {
    chartData,
    kpis: [
      { label: "Année", value: String(anneeTarget), sub: "production" },
      { label: "Produits", value: String(chartData.length), sub: "affichés" },
    ],
    meta: { unit: "tonnes", nameKey: "name", yKeys: ["value"], source: SOURCE_AGRI, annee: anneeTarget },
  };
}

// ============================================================
// 10. Élevage
// ============================================================
async function elevage(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const indicateur = params.indicateur || "Effectifs";
  const anneeTarget = num(params.annee) ?? (await latestYear("elevage")) ?? 2023;

  const { data } = await sb
    .from("elevage")
    .select("espece,valeur,unite")
    .eq("indicateur", indicateur)
    .eq("annee", anneeTarget)
    .not("valeur", "is", null);

  // Dédup par espèce (première occurrence)
  const seen = new Set<string>();
  let unit = "Nombre";
  const rows = (data || []).filter((r: any) => {
    if (seen.has(r.espece)) return false;
    seen.add(r.espece);
    if (r.unite) unit = r.unite;
    return true;
  });
  const chartData: DataPoint[] = rows
    .filter((r: any) => !String(r.espece).toLowerCase().includes("total"))
    .map((r: any) => ({ name: cap(String(r.espece).toLowerCase()), value: Math.round(r.valeur) }))
    .sort((a, b) => (b.value as number) - (a.value as number));

  const top = chartData[0] as any;
  const kpis: Kpi[] = [
    { label: cap(String(indicateur).toLowerCase()), value: String(anneeTarget), sub: unit },
    ...(top ? [{ label: "Espèce dominante", value: top.name, sub: fmtCompact(top.value) }] : []),
  ];

  return {
    chartData,
    kpis,
    meta: { unit, nameKey: "name", yKeys: ["value"], source: SOURCE_AGRI, annee: anneeTarget },
  };
}

// ============================================================
// 11. Pêche nationale
// ============================================================
async function peche(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const mesure =
    params.mesure === "Valeur commerciale estimée"
      ? "Valeur commerciale estimée"
      : "Quantité";
  const anneeTarget = num(params.annee) ?? (await latestYear("peche_nationale")) ?? 2023;

  const { data } = await sb
    .from("peche_nationale")
    .select("type_peche,espece,valeur,unite")
    .eq("mesure", mesure)
    .eq("annee", anneeTarget)
    .not("valeur", "is", null);

  // Chaque type de pêche possède une ligne "TOTAL" (total du type) + des
  // lignes par espèce. On utilise la ligne TOTAL si elle existe (authoritaire,
  // et capte les types sans détail par espèce), sinon on somme les espèces.
  const sumNoTotal: Record<string, number> = {};
  const totalRow: Record<string, number> = {};
  const types = new Set<string>();
  let unit = mesure === "Quantité" ? "tonne" : "FCFA";

  (data || []).forEach((r: any) => {
    const v = num(r.valeur);
    if (r.unite) unit = r.unite;
    const t = r.type_peche;
    types.add(t);
    if (v === null) return;
    if (String(r.espece).toUpperCase().includes("TOTAL")) {
      totalRow[t] = v;
    } else {
      sumNoTotal[t] = (sumNoTotal[t] || 0) + v;
    }
  });

  const chartData: DataPoint[] = [...types]
    .map((t) => ({
      name: cap(t),
      value: Math.round(
        totalRow[t] !== undefined ? totalRow[t] : sumNoTotal[t] || 0
      ),
    }))
    .filter((d) => (d.value as number) > 0)
    .sort((a, b) => (b.value as number) - (a.value as number));

  const top = chartData[0] as any;
  const total = chartData.reduce((s, d) => s + (d.value as number), 0);
  const kpis: Kpi[] = [
    { label: cap(mesure.toLowerCase()), value: String(anneeTarget), sub: unit },
    ...(top
      ? [{ label: "Type dominant", value: top.name, sub: fmtCompact(top.value) + " " + unit }]
      : []),
    ...(total > 0
      ? [{ label: "Total captures", value: fmtCompact(total), sub: unit }]
      : []),
  ];

  return {
    chartData,
    kpis,
    meta: { unit, nameKey: "name", yKeys: ["value"], source: SOURCE_PECHE, annee: anneeTarget, mesure },
  };
}

// ============================================================
// 12. Mines
// ============================================================
async function mines(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const indicateur = params.indicateur === "Exportation" ? "Exportation" : "Production";
  const anneeTarget = num(params.annee) ?? (await latestYear("mines")) ?? 2023;
  const matiere = params.matiere ? String(params.matiere) : null;

  // Cas : une matière précise -> série temporelle (volume)
  if (matiere) {
    const { data } = await sb
      .from("mines")
      .select("annee,valeur,unite")
      .eq("indicateur", indicateur)
      .eq("matiere", matiere)
      .eq("mesure", "Volume")
      .order("annee");
    let unit = "tonne";
    const chartData: DataPoint[] = (data || [])
      .filter((r: any) => {
        if (r.valeur === null) return false;
        if (r.unite) unit = r.unite;
        return true;
      })
      .map((r: any) => ({ annee: r.annee, valeur: Math.round(r.valeur) }));
    const last = chartData[chartData.length - 1] as any;
    return {
      chartData,
      kpis: last
        ? [{ label: `${cap(matiere.toLowerCase())} ${last.annee}`, value: fmtCompact(last.valeur), sub: unit }]
        : [],
      meta: { unit, xKey: "annee", yKeys: ["valeur"], source: SOURCE_MINES, annee: anneeTarget, matiere },
    };
  }

  // Cas général : classement des matières (mesure Valeur si dispo, sinon Volume)
  const { data } = await sb
    .from("mines")
    .select("matiere,valeur,unite")
    .eq("indicateur", indicateur)
    .eq("annee", anneeTarget)
    .eq("mesure", "Valeur")
    .not("valeur", "is", null)
    .order("valeur", { ascending: false })
    .limit(10);

  const seen = new Set<string>();
  let unit = "M FCFA";
  const chartData: DataPoint[] = (data || [])
    .filter((r: any) => {
      if (seen.has(r.matiere)) return false;
      seen.add(r.matiere);
      if (r.unite) unit = r.unite;
      return true;
    })
    .map((r: any) => ({ name: cap(String(r.matiere).toLowerCase()), value: Math.round(r.valeur) }));

  const top = chartData[0] as any;
  const kpis: Kpi[] = [
    { label: indicateur, value: String(anneeTarget), sub: "mines & énergie" },
    ...(top ? [{ label: "Matière dominante", value: top.name, sub: fmtCompact(top.value) }] : []),
  ];

  return {
    chartData,
    kpis,
    meta: { unit, nameKey: "name", yKeys: ["value"], source: SOURCE_MINES, annee: anneeTarget },
  };
}

// ============================================================
// 13. Gaz naturel — agrégé par année (moyenne annuelle)
//     Les dates brutes sont en texte ("Apr 2014" ou "2015-01") ;
//     on parse, on trie chronologiquement et on agrège par année
//     pour éviter une courbe illisible (données mensuelles).
// ============================================================
const MONTH_ABBR: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
function parseYear(raw: string): number | null {
  const s = String(raw).trim();
  // "Mon YYYY" (ex: "Apr 2014") — éventuellement localisé
  const mon = s.match(/^([A-Za-zÀ-ÿ]{3,})[.\s-]+(\d{4})$/);
  if (mon) {
    const key = mon[1].toLowerCase().slice(0, 3);
    if (key in MONTH_ABBR) return Number(mon[2]);
  }
  // "YYYY-MM" ou "YYYY-MM-..."
  const iso = s.match(/^(\d{4})-\d{2}/);
  if (iso) return Number(iso[1]);
  // Fallback : extraire une année à 4 chiffres
  const y = s.match(/(\d{4})/);
  return y ? Number(y[1]) : null;
}

async function gazNaturel(_params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const { data } = await sb
    .from("gaz_naturel")
    .select("date,valeur");

  const byYear: Record<number, { sum: number; n: number }> = {};
  (data || []).forEach((r: any) => {
    const v = num(r.valeur);
    if (v === null) return;
    const year = parseYear(r.date);
    if (year === null) return;
    if (!byYear[year]) byYear[year] = { sum: 0, n: 0 };
    byYear[year].sum += v;
    byYear[year].n += 1;
  });

  const chartData: DataPoint[] = Object.keys(byYear)
    .map(Number)
    .sort((a, b) => a - b) // tri chronologique strict
    .map((y) => ({ annee: y, valeur: Math.round(byYear[y].sum / byYear[y].n) }));

  const last = chartData[chartData.length - 1] as any;
  const first = chartData[0] as any;
  const kpis: Kpi[] = [];
  if (last)
    kpis.push({
      label: `Production ${last.annee}`,
      value: fmtCompact(last.valeur),
      sub: "moy. annuelle",
    });
  if (first && last && (first.valeur as number))
    kpis.push({
      label: "Évolution",
      value: fmtPct(
        (((last.valeur as number) / (first.valeur as number) - 1) * 100)
      ),
      sub: "depuis " + first.annee,
    });

  return {
    chartData,
    kpis,
    meta: { unit: "", xKey: "annee", yKeys: ["valeur"], source: SOURCE_MINES },
  };
}

// ============================================================
// 14. Régions — infos (métadonnées)
// ============================================================
async function regionsInfo(_params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const { data } = await sb
    .from("regions")
    .select("code,nom,chef_lieu,monument,presentation")
    .order("nom");
  const chartData: DataPoint[] = (data || []).map((r: any) => ({
    name: r.nom,
    chef_lieu: r.chef_lieu,
    monument: r.monument,
    presentation: r.presentation,
  }));
  const kpis: Kpi[] = [
    { label: "Régions du Sénégal", value: String(chartData.length), sub: "collectivités" },
  ];
  return {
    chartData,
    kpis,
    meta: { nameKey: "name", source: "ANSD — Régions" },
  };
}

// ============================================================
// 15. Inflation (IHPC) — glissement annuel (YoY %) par zone × produit
// ============================================================
const SOURCE_PRIX = "ANSD — Prix & inflation";

// Décale un mois 'YYYY-MM' de `delta` mois
function shiftMois(m: string, delta: number): string {
  const parts = String(m).split("-");
  if (parts.length !== 2) return m;
  const y = Number(parts[0]);
  const mm = Number(parts[1]);
  if (!Number.isFinite(y) || !Number.isFinite(mm)) return m;
  const total = y * 12 + (mm - 1) + delta;
  const Y = Math.floor(total / 12);
  const M = (total % 12) + 1;
  return `${Y}-${String(M).padStart(2, "0")}`;
}

async function inflationIhpc(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const zone = String(params.zone || "Sénégal");
  const produit = String(params.produit || "INDICE GLOBAL");

  const { data } = await sb
    .from("inflation_ihpc")
    .select("mois,indice")
    .eq("zone", zone)
    .eq("produit", produit)
    .order("mois");

  const map: Record<string, number> = {};
  (data || []).forEach((r: any) => {
    if (r.indice !== null && r.indice !== undefined) map[r.mois] = Number(r.indice);
  });
  const mois = Object.keys(map).sort();

  // Glissement annuel (YoY %) : indice[m] / indice[m-12] - 1
  const chartData: DataPoint[] = mois.map((m) => {
    const prev = map[shiftMois(m, -12)];
    const yoy = prev ? Number(((map[m] / prev - 1) * 100).toFixed(1)) : null;
    return { mois: m, inflation: yoy };
  });

  const valid = chartData.filter((d) => d.inflation !== null) as any[];
  const last = valid[valid.length - 1];
  const vals = valid.map((d) => d.inflation as number);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const maxV = vals.length ? Math.max(...vals) : null;
  const kpis: Kpi[] = [];
  if (last)
    kpis.push({
      label: `Inflation ${last.mois}`,
      value: `${last.inflation}%`,
      sub: `${zone}`,
    });
  if (avg !== null) kpis.push({ label: "Moyenne période", value: `${avg.toFixed(1).replace(".", ",")}%`, sub: "glissement annuel" });
  if (maxV !== null) kpis.push({ label: "Pic", value: `${maxV.toFixed(1).replace(".", ",")}%`, sub: "sur la période" });

  return {
    chartData,
    kpis,
    meta: {
      unit: "%",
      xKey: "mois",
      yKeys: ["inflation"],
      source: SOURCE_PRIX,
      zone,
      produit,
    },
  };
}

// ============================================================
// 16. Prix industriels (IPPI) — indice brut base 100, par secteur
//     Le secteur demandé (via l'IA) est résolu par matching flou
//     sur la liste réelle des secteurs (cas/accent/pluriel/mots-clés).
// ============================================================
const normStr = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SECTOR_STOP = new Set([
  "de", "du", "des", "et", "le", "la", "les", "produits", "produit",
  "industrie", "industries", "d", "l", "au", "aux", "un", "une", "dont",
  "secteur", "sur", "dans", "ou", "the", "of", "for", "base", "indices",
]);
const sectorStems = (s: string) =>
  normStr(s)
    .split(" ")
    .filter((t) => t.length > 2 && !SECTOR_STOP.has(t))
    .map((t) => t.slice(0, 5));

// Résout un secteur demandé (libre) vers un secteur existant en base.
function matchSector(requested: string, all: string[]): string | null {
  const rn = normStr(requested);
  if (!rn) return null;
  // 1. égalité insensible à la casse/aux accents
  let m = all.find((s) => normStr(s) === rn);
  if (m) return m;
  // 2. inclusion (l'un contient l'autre)
  m = all.find((s) => {
    const n = normStr(s);
    return n.includes(rn) || rn.includes(n);
  });
  if (m) return m;
  // 3. recoupement de tokens (radical 5 car.) — gère singulier/pluriel
  const rt = sectorStems(requested);
  if (rt.length) {
    let best: string | null = null;
    let bestScore = 0;
    for (const s of all) {
      const st = sectorStems(s);
      const score = rt.filter((t) => st.includes(t)).length;
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    }
    if (best && bestScore > 0) return best;
  }
  return null;
}

async function fetchAllSectors(): Promise<string[]> {
  const sb = getSupabaseServer();
  const { data } = await sb
    .from("ppi_industriel")
    .select("secteur,mois")
    .order("mois", { ascending: false })
    .limit(400);
  const seen = new Set<string>();
  const list: string[] = [];
  (data || []).forEach((r: any) => {
    if (r.secteur && !seen.has(r.secteur)) {
      seen.add(r.secteur);
      list.push(r.secteur);
    }
  });
  return list;
}

async function prixIndustrielsIppi(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  const requested = params.secteur ? String(params.secteur) : null;

  const allSectors = await fetchAllSectors();
  const DEFAULT =
    allSectors.find((s) => normStr(s).includes("ensemble")) ||
    "ENSEMBLE HORS EGRENAGE DE COTON";

  // Résolution du secteur demandé (fuzzy) → secteur exact en base
  let secteur = DEFAULT;
  if (requested) {
    const matched = matchSector(requested, allSectors);
    if (matched) secteur = matched;
  }

  const { data } = await sb
    .from("ppi_industriel")
    .select("mois,indice")
    .eq("secteur", secteur)
    .order("mois");

  const chartData: DataPoint[] = (data || [])
    .filter((r: any) => r.indice !== null && r.indice !== undefined)
    .map((r: any) => ({ mois: r.mois, indice: Number(r.indice) }));

  const last = chartData[chartData.length - 1] as any;
  const first = chartData[0] as any;
  const evol =
    first && last && first.indice
      ? Number((((last.indice / first.indice) - 1) * 100).toFixed(1))
      : null;

  const kpis: Kpi[] = [];
  if (last)
    kpis.push({
      label: `Indice ${last.mois}`,
      value: String(last.indice),
      sub: "base 100",
    });
  if (evol !== null && first)
    kpis.push({
      label: "Évolution",
      value: (evol >= 0 ? "+" : "") + evol.toFixed(1).replace(".", ",") + "%",
      sub: "depuis " + first.mois,
    });

  return {
    chartData,
    kpis,
    meta: {
      unit: "indice base 100",
      xKey: "mois",
      yKeys: ["indice"],
      source: SOURCE_PRIX,
      secteur,
    },
  };
}

// ============================================================
// 17. Eau (SENEAU) — production/ventes annuelles par zone × catégorie
// ============================================================
async function eauSeneau(params: Record<string, any>): Promise<DataResult> {
  const sb = getSupabaseServer();
  // "Ventes d'eau" dispose du détail par catégorie (Grands consommateurs, etc.) ;
  // "Production d'eau" n'existe qu'en catégorie TOTAL.
  const indicateur =
    params.indicateur === "Production d'eau" ? "Production d'eau" : "Ventes d'eau";
  const zone = String(params.zone || "Sénégal");
  let categorie = String(params.categorie || "Grands consommateurs");
  if (indicateur === "Production d'eau" && categorie !== "TOTAL") {
    categorie = "TOTAL";
  }

  const { data } = await sb
    .from("eau_seneau")
    .select("annee,valeur")
    .eq("indicateur", indicateur)
    .eq("zone", zone)
    .eq("categorie", categorie)
    .order("annee");

  const seen = new Set<number>();
  const chartData: DataPoint[] = (data || [])
    .filter((r: any) => {
      if (r.valeur === null || r.valeur === undefined || seen.has(r.annee))
        return false;
      seen.add(r.annee);
      return true;
    })
    .map((r: any) => ({ annee: r.annee, valeur: Math.round(Number(r.valeur)) }));

  const last = chartData[chartData.length - 1] as any;
  const first = chartData[0] as any;
  const kpis: Kpi[] = [];
  if (last)
    kpis.push({
      label: `${indicateur} ${last.annee}`,
      value: fmtCompact(last.valeur),
      sub: "m³",
    });
  if (first && last && first.valeur) {
    const evo = (last.valeur / first.valeur - 1) * 100;
    kpis.push({
      label: "Évolution",
      value: (evo >= 0 ? "+" : "") + evo.toFixed(0).replace(".", ",") + "%",
      sub: "depuis " + first.annee,
    });
  }

  return {
    chartData,
    kpis,
    meta: {
      unit: "m³",
      xKey: "annee",
      yKeys: ["valeur"],
      source: "ANSD — Eau (SENEAU)",
      indicateur,
      zone,
      categorie,
    },
  };
}

// ============================================================
// REGISTRE — exposé au routeur
// ============================================================
export type DataFnHandler = (
  params: Record<string, any>
) => Promise<DataResult>;

export const DATA_FUNCTIONS: Record<string, DataFnHandler> = {
  pib_evolution: pibEvolution,
  pib_structure: pibStructure,
  fiscalite: fiscalite,
  commerce_annuel: commerceAnnuel,
  commerce_top_pays: (p) => commerceTop(p, "commerce_pays"),
  commerce_top_produits: (p) => commerceTop(p, "commerce_produit"),
  emploi_regions: emploiRegions,
  agriculture_regions: agricultureRegions,
  agriculture_nationale: agricultureNationale,
  elevage: elevage,
  peche: peche,
  mines: mines,
  gaz_naturel: gazNaturel,
  regions_info: regionsInfo,
  inflation_ihpc: inflationIhpc,
  prix_industriels_ippi: prixIndustrielsIppi,
  eau_seneau: eauSeneau,
};

export async function runDataFunction(
  name: string,
  params: Record<string, any>
): Promise<DataResult | null> {
  const fn = DATA_FUNCTIONS[name];
  if (!fn) return null;
  return fn(params || {});
}

