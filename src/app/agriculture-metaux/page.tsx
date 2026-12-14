"use client";

// ============================================================
// PAGE AGRICULTURE & MÉTAUX (/agriculture-metaux)
// ------------------------------------------------------------
// 4 blocs sectoriels, chacun avec ses filtres (composant Select) :
//   1. Agriculture — série d'une culture + top 10 national
//                    → table `agriculture_nationale`
//   2. Élevage     — barres empilées par espèce (viande,
//                    effectifs, lait, œufs) → table `elevage`
//   3. Pêche       — évolution par type + donut de répartition
//                    → table `peche_nationale`
//   4. Mines & gaz — série par matière/mesure + classement par
//                    valeur + gaz naturel → tables `mines`,
//                    `gaz_naturel`
// Toutes les transformations (pivot, top, agrégats) sont des
// useMemo dérivés du chargement initial unique.
// ============================================================

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Line,
  LineChart,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { TOOLTIP_STYLE, AXIS_TICK, AXIS_TICK_SM } from "@/components/charts/chartTheme";
import { supabase } from "@/lib/supabase";
import SplitSection from "@/components/macro/SplitSection";
import { useI18n } from "@/lib/i18n/context";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Md from "@/components/Md";

const fmt = (n: number, digits = 0) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

const fmtCompact = (n: number) => {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + " M";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + " K";
  return fmt(n);
};

// ============================================================
// Composant Select réutilisable — select HTML stylé avec label
// uppercase (cultures, indicateurs, types de pêche, matières…)
// ============================================================
function Select({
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

// ============================================================
// PAGE
// ============================================================
export default function AgricultureMetauxPage() {
  const { t } = useI18n();
  // Données brutes (un chargement initial, tout le reste est dérivé)
  const [agriData, setAgriData] = useState<any[]>([]);
  const [elevageData, setElevageData] = useState<any[]>([]);
  const [pecheData, setPecheData] = useState<any[]>([]);
  const [minesData, setMinesData] = useState<any[]>([]);
  const [gazData, setGazData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Segments (valeurs des filtres Select affichés dans les SplitSection)
  const [agriCulture, setAgriCulture] = useState("Oignon");
  const [elevageIndicateur, setElevageIndicateur] = useState("Viande");
  const [pecheType, setPecheType] = useState("Pêche artisanale");
  const [mineMatiere, setMineMatiere] = useState("OR");
  const [mineMesure, setMineMesure] = useState("Volume");

  // Listes d'options (remplies dynamiquement depuis la base)
  const [culturesList, setCulturesList] = useState<string[]>([]);
  const [matieresList, setMatieresList] = useState<string[]>([]);
  const [typesPecheList, setTypesPecheList] = useState<string[]>([]);

  // ----------------------------------------
  // Chargement
  // ----------------------------------------
  useEffect(() => {
    async function load() {
      // Agriculture
      const agriRes = await supabase.from("agriculture_nationale").select("*").order("annee");
      setAgriData(agriRes.data || []);
      const cultures = [...new Set((agriRes.data || []).map((r: any) => r.culture))]
        .filter((c) => !c.includes("TOTAL"));
      setCulturesList(cultures as string[]);

      // Élevage
      const elRes = await supabase.from("elevage").select("*").order("annee");
      setElevageData(elRes.data || []);

      // Pêche
      const pecheRes = await supabase.from("peche_nationale").select("*").order("annee");
      setPecheData(pecheRes.data || []);
      const types = [...new Set((pecheRes.data || []).map((r: any) => r.type_peche))];
      setTypesPecheList(types as string[]);

      // Mines
      const minesRes = await supabase.from("mines").select("*").order("annee");
      setMinesData(minesRes.data || []);
      const matieres = [...new Set((minesRes.data || []).map((r: any) => r.matiere))] as string[];
      setMatieresList(matieres);

      // Gaz
      const gazRes = await supabase.from("gaz_naturel").select("*").order("date");
      setGazData(gazRes.data || []);

      setLoading(false);
    }
    load();
  }, []);

  // ----------------------------------------
  // Données dérivées (mémo)
  // ----------------------------------------

  // Série temporelle pour la culture sélectionnée
  const agriSeries = useMemo(() => {
    return agriData
      .filter((r) => r.culture === agriCulture && r.valeur !== null)
      .map((r) => ({ annee: r.annee, valeur: r.valeur }))
      .sort((a, b) => a.annee - b.annee);
  }, [agriData, agriCulture]);

  // Top cultures (dernière année)
  const topCultures = useMemo(() => {
    const validYears = agriData.filter((r) => r.valeur !== null);
    if (validYears.length === 0) return [];
    const maxYear = Math.max(...validYears.map((r) => r.annee));
    return agriData
      .filter(
        (r) =>
          r.annee === maxYear &&
          r.valeur !== null &&
          !r.culture.includes("TOTAL") &&
          !r.culture.includes("PRODUCTION")
      )
      .map((r) => ({ name: r.culture, value: r.valeur }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [agriData]);

  // Élevage : pivot année → { annee, [espece]: valeur } pour les
  // barres empilées (une série Recharts par espèce).
  // Piège de données : la ligne "Total" n'est un doublon que lorsqu'il
  // existe un détail par espèce — pour Lait/Œufs elle est la SEULE
  // donnée. On ne l'exclut donc que si d'autres espèces existent
  // (comparaison insensible à la casse : "Total"/"TOTAL").
  const elevageSeries = useMemo(() => {
    const data = elevageData.filter(
      (r) => r.indicateur === elevageIndicateur && r.valeur !== null
    );
    const hasSpeciesDetail = data.some(
      (r) => String(r.espece).toLowerCase() !== "total"
    );
    const filtered = hasSpeciesDetail
      ? data.filter((r) => String(r.espece).toLowerCase() !== "total")
      : data;
    const annees = [...new Set(filtered.map((r) => r.annee))].sort();
    return annees.map((a) => {
      const row: any = { annee: a };
      filtered
        .filter((r) => r.annee === a)
        .forEach((r) => {
          row[r.espece] = r.valeur;
        });
      return row;
    });
  }, [elevageData, elevageIndicateur]);

  const elevageUnite = useMemo(() => {
    const item = elevageData.find((r) => r.indicateur === elevageIndicateur);
    return item?.unite || "";
  }, [elevageData, elevageIndicateur]);

  const elevageEspeces = useMemo(() => {
    const data = elevageData.filter(
      (r) => r.indicateur === elevageIndicateur
    );
    const hasSpeciesDetail = data.some(
      (r) => String(r.espece).toLowerCase() !== "total"
    );
    return [
      ...new Set(
        (hasSpeciesDetail
          ? data.filter((r) => String(r.espece).toLowerCase() !== "total")
          : data
        ).map((r) => r.espece)
      ),
    ];
  }, [elevageData, elevageIndicateur]);

  // Pêche : série par type.
  // Piège de données : "Pêche industrielle" n'a PAS de ligne TOTAL en
  // Quantité → on retombe sur la somme des espèces par année (même
  // logique que la fonction IA peche()).
  const pecheSeries = useMemo(() => {
    const data = pecheData.filter(
      (r) =>
        r.type_peche === pecheType &&
        r.mesure === "Quantité" &&
        r.valeur !== null
    );
    const byAnnee: Record<number, { total: number | null; somme: number }> = {};
    data.forEach((r) => {
      const e = byAnnee[r.annee] ||= { total: null, somme: 0 };
      if (String(r.espece).toUpperCase().includes("TOTAL")) {
        if (e.total === null) e.total = r.valeur;
      } else {
        e.somme += r.valeur;
      }
    });
    return Object.keys(byAnnee)
      .map(Number)
      .sort((a, b) => a - b)
      .map((a) => ({
        annee: a,
        valeur: byAnnee[a].total !== null ? byAnnee[a].total : byAnnee[a].somme,
      }));
  }, [pecheData, pecheType]);

  // Pêche : répartition par type (dernière année).
  // TOTAL par type si la ligne existe, sinon somme des espèces
  // (cas de la pêche industrielle, sans ligne TOTAL en Quantité).
  const pecheRepartition = useMemo(() => {
    const qData = pecheData.filter(
      (r) => r.mesure === "Quantité" && r.valeur !== null
    );
    if (qData.length === 0) return [];
    const maxYear = Math.max(...qData.map((r) => r.annee));
    const byType: Record<string, { total: number | null; somme: number }> = {};
    qData
      .filter((r) => r.annee === maxYear)
      .forEach((r) => {
        const e = byType[r.type_peche] ||= { total: null, somme: 0 };
        if (String(r.espece).toUpperCase().includes("TOTAL")) {
          if (e.total === null) e.total = r.valeur;
        } else {
          e.somme += r.valeur;
        }
      });
    return Object.entries(byType)
      .map(([name, e]) => ({
        name,
        value: e.total !== null ? e.total : e.somme,
      }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [pecheData]);

  // Mines : série pour matière + mesure
  const mineSeries = useMemo(() => {
    return minesData
      .filter(
        (r) =>
          r.matiere === mineMatiere &&
          r.mesure === mineMesure &&
          r.indicateur === "Production" &&
          r.valeur !== null
      )
      .map((r) => ({ annee: r.annee, valeur: r.valeur }))
      .sort((a, b) => a.annee - b.annee);
  }, [minesData, mineMatiere, mineMesure]);

  const mineUnite = useMemo(() => {
    const item = minesData.find(
      (r) => r.matiere === mineMatiere && r.mesure === mineMesure
    );
    return item?.unite || "";
  }, [minesData, mineMatiere, mineMesure]);

  // Top mines (dernière année, par valeur)
  const topMines = useMemo(() => {
    const valData = minesData.filter(
      (r) => r.mesure === "Valeur" && r.indicateur === "Production" && r.valeur !== null
    );
    if (valData.length === 0) return [];
    const maxYear = Math.max(...valData.map((r) => r.annee));
    return minesData
      .filter(
        (r) =>
          r.annee === maxYear &&
          r.mesure === "Valeur" &&
          r.indicateur === "Production" &&
          r.valeur !== null
      )
      .map((r) => ({ name: r.matiere, value: r.valeur }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [minesData]);

  // Gaz : série mensuelle ("2024-05") → cumul annuel
  const gazSeries = useMemo(() => {
    const byYear: Record<number, number> = {};
    gazData.forEach((r) => {
      if (r.valeur === null) return;
      const year = parseInt(r.date.split("-")[0]);
      if (!isNaN(year)) {
        byYear[year] = (byYear[year] || 0) + r.valeur;
      }
    });
    return Object.keys(byYear)
      .map(Number)
      .sort()
      .map((y) => ({ annee: y, valeur: Math.round(byYear[y] * 10) / 10 }));
  }, [gazData]);

  // Couleurs
  const elevageColors = ["#00853f", "#e0a800", "#e31b23", "#12b76a", "#006e34", "#8a6d1a"];
  const pechePieColors = ["#00853f", "#e0a800", "#e31b23", "#12b76a"];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f0]">
        <div className="w-10 h-10 border-2 border-[#00853f]/20 border-t-[#00853f] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f0]">
      {/* Header */}
      <header className="sticky top-0 z-[500] glass-nav py-3 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 flex items-center justify-between">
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

      {/* Hero */}
      <section className="relative h-[50vh] min-h-[400px] overflow-hidden flex items-center">
        <img
          src="/sn.1.jpg"
          alt="Pirogues sur la côte sénégalaise"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/30" />
        <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12 w-full">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl text-white"
          >
            <span className="text-xs font-bold tracking-[0.2em] text-[#fdef42] uppercase mb-4 flex items-center gap-2">
              <span className="w-8 h-px bg-[#fdef42]" />
              {t.agri.eyebrow}
            </span>
            <h1 className="font-poppins text-4xl sm:text-5xl lg:text-7xl font-black leading-[1.05] mb-4">
              {t.agri.title1}
              <br />
              {t.agri.title2}
            </h1>
            <p className="text-lg text-white/80 leading-relaxed max-w-lg">
              {t.agri.heroDesc}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contenu */}
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16 lg:py-24">
        {/* ============ BLOC 1 : AGRICULTURE ============ */}
        <div className="mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.agri.secAgri}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.agri.secAgriDesc}
          </p>
        </div>

        {/* Split 1 : Évolution d'une culture (segment) */}
        {agriSeries.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.parCulture}
            title={t.pages.agri.titreCulture(agriCulture.toLowerCase())}
            text={
              <>
                <Md
                  text={t.pages.agri.agriT1({
                    annee: agriSeries[agriSeries.length - 1].annee,
                    culture: agriCulture.toLowerCase(),
                    valeur: fmt(agriSeries[agriSeries.length - 1].valeur),
                  })}
                />
                {agriSeries.length > 1 && (
                  <Md
                    text={t.pages.agri.agriT2({
                      debut: agriSeries[0].annee,
                      vDebut: fmt(agriSeries[0].valeur),
                      fin: agriSeries[agriSeries.length - 1].annee,
                      vFin: fmt(agriSeries[agriSeries.length - 1].valeur),
                    })}
                  />
                )}
                {/* Sélecteur de culture */}
                <div className="mt-4">
                  <Select
                    label={t.agri.filtres.culture}
                    value={agriCulture}
                    onChange={setAgriCulture}
                    options={culturesList.map((c) => ({
                      value: c,
                      label: c,
                    }))}
                  />
                </div>
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={agriSeries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} t`, "Production"]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Area
                      type="monotone"
                      dataKey="valeur"
                      stroke="#00853f"
                      strokeWidth={2}
                      fill="url(#areaGreen)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 2 : Top cultures (dernière année) */}
        {topCultures.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.classement}
            title={t.pages.agri.titres.principales}
            reverse
            text={
              <>
                <Md
                  text={t.pages.agri.topT1({
                    culture: topCultures[0].name.toLowerCase(),
                    valeur: fmt(topCultures[0].value),
                    annee: agriSeries[agriSeries.length - 1]?.annee ?? "",
                  })}
                />
                <Md
                  text={t.pages.agri.topT2({
                    total: fmt(topCultures.slice(0, 3).reduce((s, d) => s + d.value, 0)),
                  })}
                />
              </>
            }
            visual={
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topCultures}
                    layout="vertical"
                    margin={{ top: 0, right: 20, bottom: 0, left: 60 }}
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK_SM} axisLine={false} tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={AXIS_TICK_SM} axisLine={false} tickLine={false}
                      width={80}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} t`, "Production"]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar dataKey="value" fill="url(#barGreenH)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* ============ BLOC 2 : ÉLEVAGE ============ */}
        <div className="mt-20 mb-12 pt-12 border-t border-black/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.agri.secElevage}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.agri.secElevageDesc}
          </p>
        </div>

        {/* Split 3 : Élevage (segment indicateur) */}
        {elevageSeries.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.animales}
            title={t.pages.agri.elevTitre[elevageIndicateur] ?? elevageIndicateur}
            text={
              <>
                <p>
                  {t.pages.agri.elevDesc[elevageIndicateur] ?? elevageIndicateur}
                </p>
                <p className="text-sm text-[#666]">
                  {t.pages.agri.unite} : <strong>{elevageUnite}</strong>
                </p>
                <div className="mt-4">
                  <Select
                    label={t.agri.filtres.indicateur}
                    value={elevageIndicateur}
                    onChange={setElevageIndicateur}
                    options={[
                      { value: "Viande", label: t.agri.filtres.viande },
                      { value: "Effectifs", label: t.agri.filtres.effectifs },
                      { value: "Lait", label: t.agri.filtres.lait },
                      { value: "Œufs", label: t.agri.filtres.oeufs },
                    ]}
                  />
                </div>
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={elevageSeries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => fmt(v)}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    {elevageEspeces.map((esp, i) => (
                      <Bar
                        key={esp}
                        dataKey={esp}
                        stackId="a"
                        fill={elevageColors[i % elevageColors.length]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* ============ BLOC 3 : PÊCHE ============ */}
        <div className="mt-20 mb-12 pt-12 border-t border-black/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.agri.secPeche}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.agri.secPecheDesc}
          </p>
        </div>

        {/* Split 4 : Pêche évolution (segment type) */}
        {pecheSeries.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.halieutiques}
            title={t.pages.agri.titrePeche(pecheType.toLowerCase())}
            text={
              <>
                <Md
                  text={t.pages.agri.pecheT1({
                    annee: pecheSeries[pecheSeries.length - 1].annee,
                    type: pecheType.toLowerCase(),
                    valeur: fmt(pecheSeries[pecheSeries.length - 1].valeur),
                  })}
                />
                <Md text={t.pages.agri.pecheT2} />
                <div className="mt-4">
                  <Select
                    label={t.agri.filtres.typePeche}
                    value={pecheType}
                    onChange={setPecheType}
                    options={typesPecheList.map((t) => ({
                      value: t,
                      label: t,
                    }))}
                  />
                </div>
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={pecheSeries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} t`, "Captures"]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Area
                      type="monotone"
                      dataKey="valeur"
                      stroke="#00853f"
                      strokeWidth={2}
                      fill="url(#areaGreen)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 5 : Répartition pêche (pie chart) */}
        {pecheRepartition.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.repartition}
            title={t.pages.agri.titres.pilier}
            reverse
            text={
              <>
                <Md text={t.pages.agri.repT1} />
                <Md text={t.pages.agri.repT2} />
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pecheRepartition}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      paddingAngle={3}
                      cornerRadius={6}
                      innerRadius={40}
                      label={({ name, percent }: any) =>
                        `${(percent * 100).toFixed(0)}%`
                      }
                      labelLine={false}
                    >
                      {pecheRepartition.map((_, i) => (
                        <Cell key={i} fill={pechePieColors[i % pechePieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: any) => `${fmt(v)} t`}
                      contentStyle={TOOLTIP_STYLE}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-4 mt-2 text-xs">
                  {pecheRepartition.map((p, i) => (
                    <span key={i} className="flex items-center gap-1.5 text-[#444]">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ background: pechePieColors[i % pechePieColors.length] }}
                      />
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            }
          />
        )}

        {/* ============ BLOC 4 : MINES & MÉTAUX ============ */}
        <div className="mt-20 mb-12 pt-12 border-t border-black/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.agri.secMines}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.agri.secMinesDesc}
          </p>
        </div>

        {/* Split 6 : Mine évolution (segments matière + mesure) */}
        {mineSeries.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.miniere}
            title={t.pages.agri.titreMine(mineMatiere.toLowerCase())}
            text={
              <>
                <Md
                  text={t.pages.agri.mineT1({
                    annee: mineSeries[mineSeries.length - 1].annee,
                    matiere: mineMatiere.toLowerCase(),
                    valeur: fmt(mineSeries[mineSeries.length - 1].valeur),
                    unite: mineUnite,
                    mesure: mineMesure.toLowerCase(),
                  })}
                />
                <div className="mt-4 flex gap-3 flex-wrap">
                  <Select
                    label={t.agri.filtres.matiere}
                    value={mineMatiere}
                    onChange={setMineMatiere}
                    options={matieresList.map((m) => ({
                      value: m,
                      label: m.charAt(0) + m.slice(1).toLowerCase(),
                    }))}
                  />
                  <Select
                    label={t.agri.filtres.mesure}
                    value={mineMesure}
                    onChange={setMineMesure}
                    options={[
                      { value: "Volume", label: t.agri.filtres.volume },
                      { value: "Valeur", label: t.agri.filtres.valeur },
                    ]}
                  />
                </div>
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mineSeries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} ${mineUnite}`, mineMatiere]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Line
                      type="monotone"
                      dataKey="valeur"
                      stroke="#00853f"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#00853f" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 7 : Top mines (valeur) */}
        {topMines.length > 0 && (
          <SplitSection
            eyebrow={t.pages.agri.titres.classement}
            title={t.pages.agri.titres.matieres}
            reverse
            text={
              <>
                <Md
                  text={t.pages.agri.topMineT1({
                    matiere: topMines[0].name.toLowerCase(),
                    valeur: fmtCompact(topMines[0].value),
                  })}
                />
                <Md text={t.pages.agri.topMineT2} />
              </>
            }
            visual={
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topMines}
                    layout="vertical"
                    margin={{ top: 0, right: 20, bottom: 0, left: 60 }}
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK_SM} axisLine={false} tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={AXIS_TICK_SM} axisLine={false} tickLine={false}
                      width={80}
                      tickFormatter={(v) => v.charAt(0) + v.slice(1).toLowerCase()}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} M FCFA`, "Valeur"]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar dataKey="value" fill="url(#barGreenH)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 8 : Gaz naturel */}
        {gazSeries.length > 0 && (
          <SplitSection
            eyebrow="Énergie"
            title={t.pages.agri.titres.gaz}
            text={
              <>
                <Md
                  text={t.pages.agri.gazT1({
                    valeur: fmtCompact(gazSeries[gazSeries.length - 1].valeur),
                    annee: gazSeries[gazSeries.length - 1].annee,
                  })}
                />
                <p className="text-sm text-[#666]">{t.pages.agri.gazT2}</p>
              </>
            }
            visual={
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={gazSeries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => fmt(v)}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Area
                      type="monotone"
                      dataKey="valeur"
                      stroke="#e31b23"
                      strokeWidth={2}
                      fill="url(#areaRed)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}
