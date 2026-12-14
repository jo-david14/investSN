"use client";

// ============================================================
// PAGE MACROÉCONOMIE (/macro)
// ------------------------------------------------------------
// Tableau de bord "Cadre macroéconomique" du Sénégal :
//   Bloc 1 — Le pouls de l'économie
//     · KPI d'en-tête (PIB, balance, taux de couverture)
//     · PIB + croissance (barres)      → table `pib`
//     · Commerce extérieur (aires)     → table `commerce_pays`
//     · Top partenaires (barres horiz.) → table `commerce_pays`
//   Bloc 2 — Structure de l'économie
//     · Répartition primaire/secondaire/tertiaire (donut)
//     · 27 branches de la valeur ajoutée (barres horiz.)
// Données chargées côté client via Supabase (anon + RLS).
// Chaque visuel est encapsulé dans un <SplitSection>
// (texte éditorial à gauche, graphique Recharts à droite).
// ============================================================

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, TrendingUp, TrendingDown } from "lucide-react";
import Logo from "@/components/Logo";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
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

// Formatage : 1234567 → "1 234 567" (séparateur français)
const fmt = (n: number, digits = 0) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

// Formatage compact pour les axes : 1,2 M / 15 K
const fmtCompact = (n: number) => {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + " B";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + " K";
  return fmt(n);
};

export default function MacroPage() {
  const { t } = useI18n();
  // ----------------------------------------
  // États
  // ----------------------------------------
  const [pibData, setPibData] = useState<any[]>([]);          // série { annee, pib, croissance }
  const [commerceAnnee, setCommerceAnnee] = useState<any[]>([]); // série { annee, exp, imp, balance, couverture }
  const [topPays, setTopPays] = useState<any[]>([]);          // top 10 clients à l'export
  const [topProduits, setTopProduits] = useState<any[]>([]);  // top 8 produits exportés
  const [loading, setLoading] = useState(true);

  // ----------------------------------------
  // Chargement (bloc 1 : PIB + commerce)
  // ----------------------------------------
  useEffect(() => {
    async function load() {
      // 1. PIB par année
      const pibRes = await supabase
        .from("pib")
        .select("composante,annee,valeur")
        .eq("base", "Base 2014")
        .order("annee");
      const pibRaw = (pibRes.data || []).filter(
        (r: any) =>
          r.valeur !== null && !r.composante.includes("En millions")
      );

      // PIB par année (déduplication + filtrer les NULL)
      const pibByYear: Record<number, number> = {};
      pibRaw
        .filter(
          (r: any) =>
            r.composante === "PRODUIT INTERIEUR BRUT" && r.valeur !== null
        )
        .forEach((r: any) => {
          if (!pibByYear[r.annee]) pibByYear[r.annee] = r.valeur;
        });

      // Croissance
      const years = Object.keys(pibByYear)
        .map(Number)
        .sort();
      const pibSeries = years.map((y) => ({
        annee: y,
        pib: pibByYear[y],
        croissance: pibByYear[y - 1]
          ? ((pibByYear[y] / pibByYear[y - 1] - 1) * 100).toFixed(1)
          : null,
      }));
      setPibData(pibSeries);

      // 2. Commerce agrégé par année (pagination pour récupérer >1000 lignes)
      const comByYear: Record<number, { exp: number; imp: number }> = {};

      // Récupérer par chunks de 1000 (limite Supabase)
      let offset = 0;
      let hasMore = true;
      while (hasMore) {
        const chunk = await supabase
          .from("commerce_pays")
          .select("flux,annee,valeur")
          .range(offset, offset + 999);
        const rows = chunk.data || [];
        rows.forEach((r: any) => {
          if (!comByYear[r.annee]) comByYear[r.annee] = { exp: 0, imp: 0 };
          if (r.flux === "Exportations") comByYear[r.annee].exp += r.valeur;
          else comByYear[r.annee].imp += r.valeur;
        });
        hasMore = rows.length === 1000;
        offset += 1000;
      }

      const comSeries = Object.keys(comByYear)
        .map(Number)
        .sort()
        .map((y) => ({
          annee: y,
          exportations: Math.round(comByYear[y].exp),
          importations: Math.round(comByYear[y].imp),
          balance: Math.round(comByYear[y].exp - comByYear[y].imp),
          couverture:
            comByYear[y].imp > 0
              ? Math.round((comByYear[y].exp / comByYear[y].imp) * 100)
              : 0,
        }));
      setCommerceAnnee(comSeries);

      // 3. Top pays (2024 = dernière année complète)
      const lastYear = 2024;
      const topExp = await supabase
        .from("commerce_pays")
        .select("pays,valeur")
        .eq("flux", "Exportations")
        .eq("annee", lastYear)
        .order("valeur", { ascending: false })
        .limit(10);
      setTopPays(
        (topExp.data || []).map((r: any) => ({
          name: r.pays,
          value: Math.round(r.valeur),
        }))
      );

      // 4. Top produits (dernière année)
      const topProd = await supabase
        .from("commerce_produit")
        .select("produit,valeur")
        .eq("flux", "Exportations")
        .eq("annee", lastYear)
        .order("valeur", { ascending: false })
        .limit(8);
      setTopProduits(
        (topProd.data || []).map((r: any) => ({
          name: r.produit.slice(0, 30),
          value: Math.round(r.valeur),
        }))
      );

      setLoading(false);
    }
    load();
  }, []);

  // ----------------------------------------
  // Chargement (bloc 2 : structure de l'économie)
  // ----------------------------------------
  const [structure, setStructure] = useState<any[]>([]); // 27 branches { name, code, value, part }
  const [secteurs, setSecteurs] = useState<any[]>([]);   // agrégat 3 secteurs pour le donut

  useEffect(() => {
    async function loadDerived() {
      // Structure économique : utiliser l'année la plus récente avec VA non null
      const vaRes = await supabase
        .from("pib")
        .select("annee,valeur")
        .eq("composante", "VALEUR AJOUTEE TOTALE")
        .not("valeur", "is", null)
        .order("annee", { ascending: false });

      const latestVA = vaRes.data && vaRes.data.length > 0 ? vaRes.data[0] : null;
      const latestYearStruct = latestVA?.annee || 2023;
      const vaTotale = latestVA?.valeur || 0;

      // Charger les branches pour la dernière année avec données
      const branchesRes = await supabase
        .from("pib")
        .select("composante,code_branche,valeur,annee")
        .not("code_branche", "is", null)
        .eq("annee", latestYearStruct);

      // Garder la première occurrence par branche
      const seen = new Set();
      const branches = (branchesRes.data || [])
        .filter((r: any) => {
          if (r.valeur === null || seen.has(r.code_branche)) return false;
          seen.add(r.code_branche);
          return true;
        })
        .map((r: any) => ({
          name: r.composante.replace(/^[A-Z]{1,3}\d{0,2}\s+/, "").slice(0, 40),
          code: r.code_branche,
          value: Math.round(r.valeur),
          part: vaTotale ? ((r.valeur / vaTotale) * 100).toFixed(1) : "0",
        }))
        .sort((a: any, b: any) => b.value - a.value);
      setStructure(branches);

      // Agréger en 3 secteurs pour le pie chart
      const PRIMAIRE = ["A00", "B00", "C00", "D00"];
      const SECONDAIRE = ["E00", "F00", "G00", "H00", "I00", "J00", "K00", "L00", "M00"];
      // Tertiaire = le reste (N00 à ZA0)

      let vaPrimaire = 0,
        vaSecondaire = 0,
        vaTertiaire = 0;
      branches.forEach((b: any) => {
        if (PRIMAIRE.includes(b.code)) vaPrimaire += b.value;
        else if (SECONDAIRE.includes(b.code)) vaSecondaire += b.value;
        else vaTertiaire += b.value;
      });

      setSecteurs([
        { name: "Secteur primaire", value: vaPrimaire, part: ((vaPrimaire / vaTotale) * 100).toFixed(1) },
        { name: "Secteur secondaire", value: vaSecondaire, part: ((vaSecondaire / vaTotale) * 100).toFixed(1) },
        { name: "Secteur tertiaire", value: vaTertiaire, part: ((vaTertiaire / vaTotale) * 100).toFixed(1) },
      ]);
    }
    loadDerived();
  }, []);

  // ----------------------------------------
  // Stats headlines : dernière année disponible + année N-1
  // (utilisées dans les KPI d'en-tête et le texte éditorial)
  // ----------------------------------------
  const latest = pibData[pibData.length - 1];
  const prev = pibData[pibData.length - 2];
  const latestCom = commerceAnnee[commerceAnnee.length - 1];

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
          src="/sn.3.jpg"
          alt="Pont Faidherbe, Saint-Louis"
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
              {t.macro.eyebrow}
            </span>
            <h1 className="font-poppins text-4xl sm:text-5xl lg:text-7xl font-black leading-[1.05] mb-4">
              {t.macro.title1}
              <br />
              {t.macro.title2}
            </h1>
            <p className="text-lg text-white/80 leading-relaxed max-w-lg">
              {t.macro.heroDesc}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contenu */}
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16 lg:py-24">
        {/* ============ BLOC 1 : Le pouls de l'économie ============ */}
        <div className="mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.macro.sec1Title}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.macro.sec1Desc}
          </p>
        </div>

        {/* Headline stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
          {latest && (
            <StatCard
              label={t.pages.macro.kpiPib(latest.annee)}
              value={fmtCompact(latest.pib)}
              sub={t.pages.macro.mFcfa}
              change={latest.croissance}
              changeLabel={t.pages.macro.croissance}
            />
          )}
          {latestCom && (
            <>
              <StatCard
                label={t.pages.macro.kpiBalance}
                value={fmtCompact(latestCom.balance)}
                sub={t.pages.macro.mFcfa}
                negative={latestCom.balance < 0}
              />
              <StatCard
                label={t.pages.macro.kpiCouverture}
                value={`${latestCom.couverture}%`}
                sub={`${latestCom.annee}`}
              />
            </>
          )}
        </div>

        {/* Split 1 : PIB + croissance */}
        {latest && prev && (
          <SplitSection
            eyebrow={t.pages.macro.titres.production}
            title={t.pages.macro.titres.croissance}
            text={
              <>
                <Md
                  text={t.pages.macro.pibT1({
                    annee: latest.annee,
                    pib: fmt(latest.pib),
                    croissance: String(latest.croissance),
                    anneePrec: prev.annee,
                  })}
                />
                <Md
                  text={t.pages.macro.pibT2({
                    debut: pibData[0].annee,
                    fin: latest.annee,
                    evol: fmt((latest.pib / pibData[0].pib - 1) * 100, 1),
                    pibDebut: fmtCompact(pibData[0].pib),
                    pibFin: fmtCompact(latest.pib),
                  })}
                />
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pibData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} M FCFA`, t.pages.macro.series.pib]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar dataKey="pib" fill="url(#barGreen)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 2 : Commerce extérieur */}
        {commerceAnnee.length > 0 && (
          <SplitSection
            eyebrow={t.pages.macro.titres.echanges}
            title={t.pages.macro.titres.deficit}
            reverse
            text={
              <>
                <Md
                  text={t.pages.macro.comT1({
                    annee: latestCom.annee,
                    exp: fmt(latestCom.exportations),
                    imp: fmt(latestCom.importations),
                  })}
                />
                <Md
                  text={t.pages.macro.comT2({
                    deficit: fmt(Math.abs(latestCom.balance)),
                    couverture: latestCom.couverture,
                  })}
                />
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={commerceAnnee} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <Tooltip
                      formatter={(v: any) => `${fmt(v)} M FCFA`}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Area
                      type="monotone"
                      dataKey="exportations"
                      stackId="1"
                      stroke="#00853f"
                      fill="url(#areaGreen)"
                      name={t.pages.macro.series.exports}
                    />
                    <Area
                      type="monotone"
                      dataKey="importations"
                      stackId="1"
                      stroke="#e31b23"
                      fill="url(#areaRed)"
                      name={t.pages.macro.series.imports}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 3 : Top partenaires */}
        {topPays.length > 0 && (
          <SplitSection
            eyebrow={t.pages.macro.titres.partenaires}
            title={t.pages.macro.titres.mali}
            text={
              <>
                <Md
                  text={t.pages.macro.paysT1({
                    annee: latestCom?.annee ?? latest.annee,
                    pays: topPays[0].name,
                    montant: fmt(topPays[0].value),
                  })}
                />
                <Md text={t.pages.macro.paysT2} />
              </>
            }
            visual={
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topPays}
                    layout="vertical"
                    margin={{ top: 0, right: 20, bottom: 0, left: 60 }}
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => fmtCompact(v)}
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={AXIS_TICK} axisLine={false} tickLine={false}
                      width={80}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} M FCFA`, t.pages.macro.series.exports]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar dataKey="value" fill="url(#barGreenH)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* ============ BLOC 2 : Structure de l'économie ============ */}
        <div className="mt-20 mb-12 pt-12 border-t border-black/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.macro.sec2Title}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.macro.sec2Desc}
          </p>
        </div>

        {/* Split 5 : Pie chart des 3 secteurs */}
        {secteurs.length > 0 && (
          <SplitSection
            eyebrow={t.pages.macro.titres.composition}
            title={t.pages.macro.titres.tertiarisee}
            text={
              <>
                <Md text={t.pages.macro.sectT1({ part: secteurs[2].part })} />
                <Md text={t.pages.macro.sectT2({ sec: secteurs[1].part, pri: secteurs[0].part })} />
                <p className="text-sm text-[#666]">{t.pages.macro.sectNote}</p>
              </>
            }
            visual={
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={secteurs}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      paddingAngle={3}
                      cornerRadius={6}
                      innerRadius={50}
                      label={({ name, part }: any) => `${part}%`}
                      labelLine={false}
                    >
                      <Cell fill="#00853f" />
                      <Cell fill="#fdef42" />
                      <Cell fill="#e31b23" />
                    </Pie>
                    <Tooltip
                      formatter={(_v: any, _n: any, entry: any) =>
                        `${entry.payload.name}: ${entry.payload.part}%`
                      }
                      contentStyle={TOOLTIP_STYLE}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Légende */}
                <div className="flex justify-center gap-6 mt-2 text-xs">
                  {secteurs.map((s, i) => (
                    <span key={i} className="flex items-center gap-1.5 text-[#444]">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{
                          background: ["#00853f", "#fdef42", "#e31b23"][i],
                        }}
                      />
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            }
          />
        )}

        {/* Split 6 : Bar chart détaillé des 27 branches */}
        {structure.length > 0 && (
          <SplitSection
            eyebrow={t.pages.macro.titres.detail}
            title={t.pages.macro.titres.branches}
            reverse
            text={
              <>
                <Md
                  text={t.pages.macro.brT1({
                    branche: structure[0].name.toLowerCase(),
                    va: fmt(structure[0].value),
                    part: structure[0].part,
                  })}
                />
                <Md
                  text={t.pages.macro.brT2({
                    b2: structure[1]?.name.toLowerCase() ?? "",
                    p2: structure[1]?.part ?? "0",
                    b3: structure[2]?.name.toLowerCase() ?? "",
                    p3: structure[2]?.part ?? "0",
                  })}
                />
                <p className="text-sm text-[#666]">
                  <Md
                    text={t.pages.macro.brNote({
                      concentration: structure
                        .slice(0, 5)
                        .reduce((s, d) => s + Number(d.part), 0)
                        .toFixed(1),
                    })}
                  />
                </p>
              </>
            }
            visual={
              <div className="h-[500px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={structure}
                    layout="vertical"
                    margin={{ top: 0, right: 20, bottom: 0, left: 100 }}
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
                      width={150}
                    />
                    <Tooltip
                      formatter={(v: any) => [`${fmt(v)} M FCFA`, t.pages.macro.series.va]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar dataKey="value" fill="url(#barGreenH)" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}

// ============================================================
// Composant : StatCard — carte KPI d'en-tête (valeur + variation
// signée avec flèche trending up/down)
// ============================================================
function StatCard({
  label,
  value,
  sub,
  change,
  changeLabel,
  negative,
}: {
  label: string;
  value: string;
  sub?: string;
  change?: string | null;
  changeLabel?: string;
  negative?: boolean;
}) {
  return (
    <div className="p-5 rounded-2xl bg-white border border-black/5">
      <p className="text-xs font-bold uppercase tracking-wider text-[#666] mb-2">
        {label}
      </p>
      <div className="flex items-baseline gap-2">
        <span
          className={`font-poppins text-2xl font-black ${
            negative ? "text-[#e31b23]" : "text-[#111]"
          }`}
        >
          {value}
        </span>
        {sub && <span className="text-xs text-[#666]">{sub}</span>}
      </div>
      {change && (
        <div className="flex items-center gap-1 mt-1 text-xs">
          {Number(change) >= 0 ? (
            <TrendingUp className="w-3.5 h-3.5 text-[#00853f]" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-[#e31b23]" />
          )}
          <span className={Number(change) >= 0 ? "text-[#00853f]" : "text-[#e31b23]"}>
            {change > "0" ? "+" : ""}
            {change}%
          </span>
          <span className="text-[#666]">{changeLabel}</span>
        </div>
      )}
    </div>
  );
}
