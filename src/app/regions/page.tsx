"use client";

// ============================================================
// PAGE RÉGIONS (/regions) — carte choroplèthe interactive
// ------------------------------------------------------------
// Principe : 3 jeux de données (agriculture / emploi / pêche)
// × une année sélectionnable (slider + bouton play) × des
// filtres propres à chaque jeu. La valeur par région est
// affichée en couleur sur la carte Leaflet du Sénégal.
//
// Flux de données :
//   1. GeoJSON des contours + table `regions` (infos éditoriales)
//   2. Années disponibles + options de filtres selon le dataset
//   3. loadMapData()   → valeurs de TOUTES les régions (carte + top 5)
//   4. loadTimeline()  → série historique de LA région cliquée
// Clic sur une région → RegionPanel (panneau latéral animé).
// ============================================================

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, Pause, ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import { supabase } from "@/lib/supabase";
import {
  CULTURES,
  TYPES_PECHE,
  TRANCHES_AGE,
} from "@/lib/regions";
import RegionPanel, {
  type RegionInfo,
  type TimelinePoint,
} from "@/components/regions/RegionPanel";
import { useI18n } from "@/lib/i18n/context";
import LanguageSwitcher from "@/components/LanguageSwitcher";

// Leaflet doit être chargé côté client uniquement (accès à window)
const SenegalMap = dynamic(
  () => import("@/components/regions/SenegalMap"),
  { ssr: false }
);

// Identifiants des 3 jeux de données proposés à l'utilisateur
// (libellés traduits via t.regions.datasets[id])
type DataSet = "agriculture" | "emploi" | "peche";

const DATA_SETS: { id: DataSet; emoji: string }[] = [
  { id: "agriculture", emoji: "🌾" },
  { id: "emploi", emoji: "💼" },
  { id: "peche", emoji: "🐟" },
];

// ============================================================
// Échelle de couleur (choroplèthe vert)
// ============================================================
// NOTE : cette fonction est un vestige de la première version —
// elle n'est plus appelée (la fabrique makeColorScale ci-dessous
// construit une échelle dynamique min/max). Conservée pour mémoire.
function colorScale(value: number | null): string {
  if (value === null || value === undefined) return "#e0e0d8";
  // On normalise entre 0 et 1 via min/max fournis à l'extérieur
  return "#9FCE98"; // fallback, sera remplacé dynamiquement
}

// Fabrique une fonction couleur : beige clair (valeur min) →
// vert foncé (valeur max). null/NaN → gris beige (données absentes).
function makeColorScale(min: number, max: number) {
  return (value: number | null): string => {
    if (value === null || value === undefined || isNaN(value)) return "#e0e0d8";
    const t = max === min ? 0.5 : (value - min) / (max - min);
    // Gradient du beige-vert au vert foncé
    const colors = [
      "#f0f5e8",
      "#d9e8c4",
      "#b8d68f",
      "#9FCE98",
      "#6fae5c",
      "#00853f",
      "#006e34",
    ];
    const idx = Math.min(
      colors.length - 1,
      Math.max(0, Math.floor(t * (colors.length - 1)))
    );
    return colors[idx];
  };
}

// ============================================================
// PAGE
// ============================================================
export default function RegionsPage() {
  const { t } = useI18n();
  // Fond de carte + infos éditoriales des régions
  const [geoData, setGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [regionsInfo, setRegionsInfo] = useState<RegionInfo[]>([]);
  const [dataSet, setDataSet] = useState<DataSet>("agriculture");

  // Filtres
  const [culture, setCulture] = useState("arachide");
  const [indicateurAgri, setIndicateurAgri] = useState<
    "superficie" | "production" | "rendement"
  >("rendement");
  const [indicateurEmploi, setIndicateurEmploi] = useState<
    "emploi" | "chomage"
  >("chomage");
  const [sexe, setSexe] = useState<"Homme" | "Femme" | "TOTAL">("TOTAL");
  const [trancheAge, setTrancheAge] = useState("TOTAL");
  const [typePeche, setTypePeche] = useState("pêche artisanale");
  const [espece, setEspece] = useState<string>("");

  // Année + animation
  const [annee, setAnnee] = useState(2023);
  const [anneesDispo, setAnneesDispo] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);

  // Données
  const [rawData, setRawData] = useState<any[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);

  // Labels dynamiques
  const [especesDispo, setEspecesDispo] = useState<string[]>([]);

  // ----------------------------------------
  // 1. Charger le GeoJSON + infos régions
  // ----------------------------------------
  useEffect(() => {
    fetch("/senegal-regions.json")
      .then((r) => r.json())
      .then(setGeoData);

    supabase
      .from("regions")
      .select("*")
      .order("nom")
      .then(({ data }) => {
        if (data) setRegionsInfo(data as RegionInfo[]);
      });
  }, []);

  // ----------------------------------------
  // 2. Charger les années disponibles + especes selon le dataset
  // ----------------------------------------
  useEffect(() => {
    if (dataSet === "agriculture") {
      // 2010-2025 par défaut
      const agriYears = Array.from({ length: 16 }, (_, i) => 2010 + i);
      setAnneesDispo(agriYears);
      // Reset si l'année actuelle n'est pas dans la plage agriculture
      setAnnee((a) => (a < 2010 || a > 2025 ? 2023 : a));
    } else if (dataSet === "emploi") {
      supabase
        .from("emploi_regions")
        .select("annee")
        .order("annee")
        .then(({ data }) => {
          if (data) {
            const yrs = [...new Set(data.map((d) => d.annee))].sort();
            setAnneesDispo(yrs);
            // Toujours reset l'année à la dernière disponible pour ce dataset
            setAnnee(yrs[yrs.length - 1]);
          }
        });
    } else if (dataSet === "peche") {
      supabase
        .from("peche_regions")
        .select("annee, espece, type_peche")
        .eq("type_peche", typePeche)
        .order("annee")
        .then(({ data }) => {
          if (data) {
            const yrs = [...new Set(data.map((d) => d.annee))].sort();
            setAnneesDispo(yrs);
            setAnnee(yrs[yrs.length - 1]);
            const esp = [...new Set(data.map((d) => d.espece))];
            setEspecesDispo(esp);
            setEspece(esp[0] || "");
          }
        });
    }
  }, [dataSet, typePeche]);

  // ----------------------------------------
  // 3. Animation auto (play)
  // ----------------------------------------
  useEffect(() => {
    if (!playing || anneesDispo.length === 0) return;
    const interval = setInterval(() => {
      setAnnee((prev) => {
        const idx = anneesDispo.indexOf(prev);
        if (idx === -1 || idx === anneesDispo.length - 1) {
          setPlaying(false);
          return prev;
        }
        return anneesDispo[idx + 1];
      });
    }, 800);
    return () => clearInterval(interval);
  }, [playing, anneesDispo]);

  // ----------------------------------------
  // 4. Charger les données pour la carte (toutes régions, année sélectionnée)
  //     useCallback : la fonction est mémoïsée, et le useEffect
  //     ci-dessous la relance dès qu'un filtre/année change.
  //     Cas particulier "rendement" : non stocké en base →
  //     calculé à la volée (production ÷ superficie, 2 requêtes).
  // ----------------------------------------
  const loadMapData = useCallback(async () => {
    // Si l'année actuelle n'est pas dans les années dispo, ne rien faire
    if (anneesDispo.length > 0 && !anneesDispo.includes(annee)) {
      setRawData([]);
      return;
    }

    let query;
    let unite = "";

    if (dataSet === "agriculture") {
      unite = indicateurAgri === "superficie" ? "ha" : "t";
      if (indicateurAgri === "rendement") {
        // Rendement = production / superficie → on charge les deux
        const [prodRes, supRes] = await Promise.all([
          supabase
            .from("agriculture_regions")
            .select("region,valeur")
            .eq("indicateur", "production")
            .eq("culture", culture)
            .eq("annee", annee),
          supabase
            .from("agriculture_regions")
            .select("region,valeur")
            .eq("indicateur", "superficie")
            .eq("culture", culture)
            .eq("annee", annee),
        ]);
        const supMap: Record<string, number> = {};
        (supRes.data || []).forEach((r: any) => {
          if (r.valeur !== null) supMap[r.region] = Number(r.valeur);
        });
        const merged = (prodRes.data || [])
          .map((r: any) => {
            const sup = supMap[r.region];
            if (r.valeur === null || !sup || sup === 0) {
              return { region: r.region, valeur: null, unite: "t/ha" };
            }
            return {
              region: r.region,
              valeur: Number(r.valeur) / sup,
              unite: "t/ha",
            };
          });
        setRawData(merged);
        return;
      }

      const res = await supabase.from("agriculture_regions")
        .select("region,valeur")
        .eq("indicateur", indicateurAgri)
        .eq("culture", culture)
        .eq("annee", annee);
      unite = indicateurAgri === "superficie" ? "ha" : "t";
      const mapped = (res.data || []).map((r: any) => ({
        region: r.region,
        valeur: r.valeur !== null ? Number(r.valeur) : null,
        unite,
      }));
      setRawData(mapped);
    } else if (dataSet === "emploi") {
      const res = await supabase
        .from("emploi_regions")
        .select("region,valeur")
        .eq("indicateur", indicateurEmploi)
        .eq("sexe", sexe)
        .eq("tranche_age", trancheAge)
        .eq("annee", annee);
      const mapped = (res.data || []).map((r: any) => ({
        region: r.region,
        valeur: r.valeur !== null ? Number(r.valeur) : null,
        unite: "%",
      }));
      setRawData(mapped);
    } else if (dataSet === "peche") {
      const res = await supabase
        .from("peche_regions")
        .select("region,valeur")
        .eq("type_peche", typePeche)
        .eq("espece", espece)
        .eq("mesure", "Quantité")
        .eq("annee", annee);
      const mapped = (res.data || []).map((r: any) => ({
        region: r.region,
        valeur: r.valeur !== null ? Number(r.valeur) : null,
        unite: "t",
      }));
      setRawData(mapped);
    }
  }, [dataSet, culture, indicateurAgri, indicateurEmploi, sexe, trancheAge, typePeche, espece, annee, anneesDispo]);

  useEffect(() => {
    loadMapData();
  }, [loadMapData]);

  // ----------------------------------------
  // 5. Charger la timeline pour la région sélectionnée
  //    (série historique affichée dans le RegionPanel)
  // ----------------------------------------
  useEffect(() => {
    if (!selectedRegion) {
      setTimeline([]);
      return;
    }

    async function loadTimeline() {
      if (!selectedRegion) return;
      if (dataSet === "agriculture") {
        if (indicateurAgri === "rendement") {
          const [prodRes, supRes] = await Promise.all([
            supabase
              .from("agriculture_regions")
              .select("annee,valeur")
              .eq("region", selectedRegion)
              .eq("indicateur", "production")
              .eq("culture", culture)
              .order("annee"),
            supabase
              .from("agriculture_regions")
              .select("annee,valeur")
              .eq("region", selectedRegion)
              .eq("indicateur", "superficie")
              .eq("culture", culture)
              .order("annee"),
          ]);
          const supMap: Record<number, number> = {};
          (supRes.data || []).forEach((r: any) => {
            if (r.valeur !== null) supMap[r.annee] = Number(r.valeur);
          });
          const merged: TimelinePoint[] = (prodRes.data || []).map((r: any) => ({
            annee: r.annee,
            valeur:
              r.valeur !== null && supMap[r.annee]
                ? Number(r.valeur) / supMap[r.annee]
                : null,
          }));
          setTimeline(merged);
        } else {
          const res = await supabase
            .from("agriculture_regions")
            .select("annee,valeur")
            .eq("region", selectedRegion)
            .eq("indicateur", indicateurAgri)
            .eq("culture", culture)
            .order("annee");
          setTimeline(
            (res.data || []).map((r: any) => ({
              annee: r.annee,
              valeur: r.valeur !== null ? Number(r.valeur) : null,
            }))
          );
        }
      } else if (dataSet === "emploi") {
        const res = await supabase
          .from("emploi_regions")
          .select("annee,valeur")
          .eq("region", selectedRegion)
          .eq("indicateur", indicateurEmploi)
          .eq("sexe", sexe)
          .eq("tranche_age", trancheAge)
          .order("annee");
        setTimeline(
          (res.data || []).map((r: any) => ({
            annee: r.annee,
            valeur: r.valeur !== null ? Number(r.valeur) : null,
          }))
        );
      } else if (dataSet === "peche") {
        const res = await supabase
          .from("peche_regions")
          .select("annee,valeur")
          .eq("region", selectedRegion)
          .eq("type_peche", typePeche)
          .eq("espece", espece)
          .eq("mesure", "Quantité")
          .order("annee");
        setTimeline(
          (res.data || []).map((r: any) => ({
            annee: r.annee,
            valeur: r.valeur !== null ? Number(r.valeur) : null,
          }))
        );
      }
    }
    loadTimeline();
  }, [selectedRegion, dataSet, culture, indicateurAgri, indicateurEmploi, sexe, trancheAge, typePeche, espece]);

  // ----------------------------------------
  // 6. Préparer dataByRegion + colorScale
  //    (dérivés mémoïsés du rawData pour la carte)
  // ----------------------------------------
  // { "DAKAR": 12.3, "THIES": 8.1, ... } — clé = code région en base
  const dataByRegion = useMemo(() => {
    const map: Record<string, number | null> = {};
    rawData.forEach((d) => {
      map[d.region] = d.valeur;
    });
    return map;
  }, [rawData]);

  // Échelle recalculée sur les min/max des valeurs affichées
  const dynamicColorScale = useMemo(() => {
    const values = rawData
      .map((d) => d.valeur)
      .filter((v): v is number => v !== null && !isNaN(v));
    if (values.length === 0) return makeColorScale(0, 1);
    return makeColorScale(Math.min(...values), Math.max(...values));
  }, [rawData]);

  // Libellé humain de l'indicateur courant (panneau + légende)
  const indicatorLabel = useMemo(() => {
    if (dataSet === "agriculture") {
      const labels: Record<string, string> = {
        superficie: `Superficie ${culture}`,
        production: `Production ${culture}`,
        rendement: `Rendement ${culture}`,
      };
      return labels[indicateurAgri];
    }
    if (dataSet === "emploi") {
      const base =
        indicateurEmploi === "emploi" ? "Taux d'emploi" : "Taux de chômage";
      const sexeLabel = sexe === "TOTAL" ? "" : ` (${sexe.toLowerCase()})`;
      const ageLabel =
        trancheAge === "TOTAL" ? "" : ` ${trancheAge}`;
      return `${base}${sexeLabel}${ageLabel}`;
    }
    return `Captures ${typePeche} (${espece.toLowerCase()})`;
  }, [dataSet, culture, indicateurAgri, indicateurEmploi, sexe, trancheAge, typePeche, espece]);

  // Unité affichée sous la légende (ha, t, t/ha, %)
  const uniteLabel = useMemo(() => {
    if (dataSet === "agriculture") {
      return indicateurAgri === "superficie"
        ? "ha"
        : indicateurAgri === "production"
        ? "t"
        : "t/ha";
    }
    if (dataSet === "emploi") return "%";
    return "t";
  }, [dataSet, indicateurAgri]);

  // Infos éditoriales de la région cliquée (fallback neutre si absente de la table)
  const selectedRegionInfo = useMemo(() => {
    if (!selectedRegion) return null;
    return (
      regionsInfo.find((r) => r.code === selectedRegion) || {
        code: selectedRegion,
        nom: selectedRegion,
        emoji: "📍",
        presentation: "",
        monument: "",
      }
    );
  }, [selectedRegion, regionsInfo]);

  // ----------------------------------------
  // RENDER
  // ----------------------------------------
  return (
    <div className="min-h-screen bg-[#f5f5f0]">
      {/* Header */}
      <header className="sticky top-0 z-[500] glass-nav py-3 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 lg:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <Logo size={36} />
            <span className="font-poppins text-xl font-extrabold tracking-wider uppercase text-[#111111]">
              Invest<span className="text-[#00853f]">SN</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-[#111111] hover:bg-[#00853f]/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.nav.accueil}
            </Link>
          </div>
        </div>
      </header>
      <div className="max-w-[1600px] mx-auto px-4 lg:px-8 pb-8">
        {/* Titre */}
        <div className="mb-6">
          <h1 className="font-poppins text-3xl md:text-4xl font-black text-[#111111] mb-1">
            {t.regions.title}
          </h1>
          <p className="text-sm text-[#666]">{t.regions.sub}</p>
        </div>

        {/* Sélecteur de dataset */}
        <div className="flex flex-wrap gap-2 mb-4">
          {DATA_SETS.map((ds) => (
            <button
              key={ds.id}
              onClick={() => setDataSet(ds.id)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 flex items-center gap-2 ${
                dataSet === ds.id
                  ? "bg-[#00853f] text-white shadow-md"
                  : "bg-white text-[#111111] hover:bg-[#00853f]/10 border border-[#00853f]/20"
              }`}
            >
              <span>{ds.emoji}</span>
              {t.regions.datasets[ds.id]}
            </button>
          ))}
        </div>

        {/* Filtres selon dataset */}
        <div className="flex flex-wrap items-center gap-3 mb-4 p-4 rounded-2xl bg-white border border-black/5">
          {dataSet === "agriculture" && (
            <>
              <FilterSelect
                label={t.regions.filtres.indicateur}
                value={indicateurAgri}
                onChange={(v) =>
                  setIndicateurAgri(v as "superficie" | "production" | "rendement")
                }
                options={[
                  { value: "rendement", label: t.regions.filtres.rendement },
                  { value: "production", label: t.regions.filtres.production },
                  { value: "superficie", label: t.regions.filtres.superficie },
                ]}
              />
              <FilterSelect
                label={t.regions.filtres.culture}
                value={culture}
                onChange={setCulture}
                options={CULTURES.map((c) => ({
                  value: c,
                  label: c.charAt(0).toUpperCase() + c.slice(1),
                }))}
              />
            </>
          )}

          {dataSet === "emploi" && (
            <>
              <FilterSelect
                label={t.regions.filtres.indicateur}
                value={indicateurEmploi}
                onChange={(v) =>
                  setIndicateurEmploi(v as "emploi" | "chomage")
                }
                options={[
                  { value: "chomage", label: t.regions.filtres.chomage },
                  { value: "emploi", label: t.regions.filtres.emploi },
                ]}
              />
              <FilterSelect
                label={t.regions.filtres.sexe}
                value={sexe}
                onChange={(v) => {
                  setSexe(v as any);
                  // Les données ANSD ne croisent pas sexe × âge :
                  // si on choisit Homme/Femme, reset l'âge à TOTAL
                  if (v !== "TOTAL") setTrancheAge("TOTAL");
                }}
                options={[
                  { value: "TOTAL", label: t.regions.filtres.tous },
                  { value: "Homme", label: t.regions.filtres.hommes },
                  { value: "Femme", label: t.regions.filtres.femmes },
                ]}
              />
              <FilterSelect
                label={t.regions.filtres.age}
                value={trancheAge}
                onChange={(v) => {
                  setTrancheAge(v);
                  // Inversement : si on choisit une tranche d'âge, reset le sexe
                  if (v !== "TOTAL") setSexe("TOTAL");
                }}
                options={TRANCHES_AGE.map((ta) => ({
                  value: ta,
                  label: ta === "TOTAL" ? t.regions.filtres.tousAges : ta,
                }))}
              />
            </>
          )}

          {dataSet === "peche" && (
            <>
              <FilterSelect
                label={t.regions.filtres.typePeche}
                value={typePeche}
                onChange={(v) => {
                  setTypePeche(v);
                  // Réinitialiser l'espèce quand on change de type
                  setEspece("");
                }}
                options={[
                  { value: "pêche artisanale", label: t.regions.filtres.artisanale },
                  { value: "pêche continentale", label: t.regions.filtres.continentale },
                ]}
              />
              <FilterSelect
                label={t.regions.filtres.espece}
                value={espece}
                onChange={setEspece}
                options={especesDispo.map((e) => ({
                  value: e,
                  label: e.charAt(0) + e.slice(1).toLowerCase(),
                }))}
              />
            </>
          )}
        </div>

        {/* Timeline (si plus d'une année) */}
        {anneesDispo.length > 1 && (
          <div className="flex items-center gap-4 mb-4 p-4 rounded-2xl bg-white border border-black/5">
            <button
              onClick={() => setPlaying(!playing)}
              className="w-10 h-10 rounded-full bg-[#00853f] text-white flex items-center justify-center hover:bg-[#006e34] transition-colors shrink-0"
            >
              {playing ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
            <span className="font-poppins text-lg font-bold text-[#00853f] w-14 text-center shrink-0">
              {annee}
            </span>
            <input
              type="range"
              min={anneesDispo[0]}
              max={anneesDispo[anneesDispo.length - 1]}
              value={annee}
              onChange={(e) => {
                setAnnee(Number(e.target.value));
                setPlaying(false);
              }}
              className="flex-1 accent-[#00853f]"
            />
          </div>
        )}

        {/* Carte + panneau */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Carte */}
          <div className="lg:col-span-8 relative h-[500px] md:h-[600px] rounded-2xl overflow-hidden bg-white border border-black/5 shadow-sm">
            {geoData ? (
              <SenegalMap
                geoData={geoData}
                dataByRegion={dataByRegion}
                selectedRegion={selectedRegion}
                onSelectRegion={setSelectedRegion}
                colorScale={dynamicColorScale}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-2 border-[#00853f]/20 border-t-[#00853f] rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Légende / stats sur la droite */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-5 rounded-2xl bg-white border border-black/5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00853f] mb-3">
                {indicatorLabel}
              </h3>
              <p className="text-xs text-[#666] mb-3">
                {t.regions.hint}
              </p>

              {/* Échelle de couleur */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] text-[#666]">
                  {rawData
                    .map((d) => d.valeur)
                    .filter((v): v is number => v !== null)
                    .length > 0
                    ? Math.min(
                        ...rawData
                          .map((d) => d.valeur)
                          .filter((v): v is number => v !== null)
                      ).toLocaleString("fr-FR", { maximumFractionDigits: 1 })
                    : "—"}
                </span>
                <div className="flex-1 h-3 rounded-full overflow-hidden flex">
                  {["#f0f5e8", "#d9e8c4", "#b8d68f", "#9FCE98", "#6fae5c", "#00853f", "#006e34"].map(
                    (c) => (
                      <div key={c} className="flex-1" style={{ background: c }} />
                    )
                  )}
                </div>
                <span className="text-[10px] text-[#666]">
                  {rawData
                    .map((d) => d.valeur)
                    .filter((v): v is number => v !== null)
                    .length > 0
                    ? Math.max(
                        ...rawData
                          .map((d) => d.valeur)
                          .filter((v): v is number => v !== null)
                      ).toLocaleString("fr-FR", { maximumFractionDigits: 1 })
                    : "—"}
                </span>
              </div>
              <p className="text-[10px] text-[#999] text-right">en {uniteLabel}</p>
            </div>

            {/* Top 5 régions */}
            <div className="p-5 rounded-2xl bg-white border border-black/5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00853f] mb-3">
                {t.regions.top5} — {annee}
              </h3>
              <div className="space-y-2">
                {rawData
                  .filter((d) => d.valeur !== null && d.region !== "SENEGAL")
                  .sort((a, b) => (b.valeur || 0) - (a.valeur || 0))
                  .slice(0, 5)
                  .map((d, i) => (
                    <div
                      key={d.region}
                      className="flex items-center justify-between text-sm cursor-pointer hover:bg-[#f5f5f0] rounded-lg px-2 py-1.5 transition-colors"
                      onClick={() => setSelectedRegion(d.region)}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-[#00853f] font-bold w-4">
                          {i + 1}
                        </span>
                        <span className="capitalize text-[#111]">
                          {d.region.toLowerCase()}
                        </span>
                      </span>
                      <span className="font-semibold text-[#111]">
                        {Number(d.valeur).toLocaleString("fr-FR", {
                          maximumFractionDigits: 1,
                        })}
                      </span>
                    </div>
                  ))}
                {rawData.filter((d) => d.valeur !== null).length === 0 && (
                  <p className="text-sm text-gray-400">{t.regions.aucuneDonnee}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Panneau latéral région (overlay) */}
      <RegionPanel
        region={selectedRegionInfo}
        timeline={timeline}
        indicatorLabel={indicatorLabel}
        unite={uniteLabel}
        onClose={() => setSelectedRegion(null)}
      />
    </div>
  );
}

// ============================================================
// Composant réutilisable : Select — champ de filtrage avec label
// (indicateur, culture, sexe, âge, type de pêche, espèce…)
// ============================================================
function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex flex-col">
      <label className="text-[10px] font-bold uppercase tracking-wider text-[#666] mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-3 py-2 rounded-lg bg-[#f5f5f0] border border-black/10 text-sm font-medium text-[#111] focus:outline-none focus:border-[#00853f] cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
