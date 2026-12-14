"use client";

// ============================================================
// PAGE FISCALITÉ & FINANCES PUBLIQUES (/climat-des-affaires/fiscalite)
// ------------------------------------------------------------
// 3 blocs thématiques :
//   1. Fiscalité — pression fiscale (impôts/PIB), impôts vs
//      subventions sur les produits   → table `pib`
//   2. Prix & inflation — IPPI (producteurs) et IHPC
//      (consommateurs)                → composants climat/*
//   3. Ressource eau — production/ventes SENEAU (proxy
//      d'activité économique)         → composant EauChart
// La pression fiscale n'est pas stockée en base : elle est
// calculée ici (impôts sur produits ÷ PIB, par année).
// ============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, TrendingUp, TrendingDown, Briefcase } from "lucide-react";
import Logo from "@/components/Logo";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  Line,
  LineChart,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { TOOLTIP_STYLE, AXIS_TICK, AXIS_TICK_SM } from "@/components/charts/chartTheme";
import { supabase } from "@/lib/supabase";
import SplitSection from "@/components/macro/SplitSection";
import IppiChart from "@/components/climat/IppiChart";
import IhpcChart from "@/components/climat/IhpcChart";
import EauChart from "@/components/climat/EauChart";
import { useI18n } from "@/lib/i18n/context";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Md from "@/components/Md";

// Formatage : 1234567 → "1 234 567" ; compact pour axes (1,2 M / 15 K)
const fmt = (n: number, digits = 0) =>
  n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

const fmtCompact = (n: number) => {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + " B";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + " K";
  return fmt(n);
};

// Une ligne par année : impôts/subventions/taxes nettes (M FCFA)
// + pressionFiscale calculée (impôts ÷ PIB, en %)
interface FisRow {
  annee: number;
  impots: number;
  subventions: number;
  taxesNettes: number;
  pressionFiscale: string | null;
}

export default function FiscalitePage() {
  const { t } = useI18n();
  const [fiscalite, setFiscalite] = useState<FisRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      // Fiscalité : impôts, subventions, taxes nettes par année
      // + PIB (pour calculer la pression fiscale)
      const fisRes = await supabase
        .from("pib")
        .select("composante,annee,valeur")
        .in("composante", [
          "Impôts sur les produits",
          "Subventions sur les produits",
          "TAXES NETTES SUR LES PRODUITS",
        ])
        .order("annee");

      // PIB par année (première valeur non nulle par année)
      const pibRes = await supabase
        .from("pib")
        .select("annee,valeur")
        .eq("composante", "PRODUIT INTERIEUR BRUT")
        .order("annee");

      const pibMap: Record<number, number> = {};
      pibRes.data?.forEach((r: any) => {
        if (r.valeur !== null && !pibMap[r.annee]) pibMap[r.annee] = r.valeur;
      });

      const fisByYear: Record<number, any> = {};
      fisRes.data?.forEach((r: any) => {
        if (r.valeur === null) return;
        if (!fisByYear[r.annee])
          fisByYear[r.annee] = {
            annee: r.annee,
            impots: 0,
            subventions: 0,
            taxesNettes: 0,
          };
        if (r.composante === "Impôts sur les produits")
          fisByYear[r.annee].impots = r.valeur;
        else if (r.composante === "Subventions sur les produits")
          fisByYear[r.annee].subventions = Math.abs(r.valeur);
        else if (r.composante === "TAXES NETTES SUR LES PRODUITS")
          fisByYear[r.annee].taxesNettes = r.valeur;
      });

      const fisSeries: FisRow[] = Object.values(fisByYear)
        .sort((a: any, b: any) => a.annee - b.annee)
        .map((d: any) => ({
          ...d,
          pressionFiscale: pibMap[d.annee]
            ? ((d.impots / pibMap[d.annee]) * 100).toFixed(1)
            : null,
        }));
      setFiscalite(fisSeries);
      setLoading(false);
    }
    load();
  }, []);

  const latestFis = fiscalite[fiscalite.length - 1];
  const firstFis = fiscalite[0];

  // Évolution de la pression fiscale sur la période (en points de %)
  const evolPression =
    latestFis && firstFis && firstFis.pressionFiscale && latestFis.pressionFiscale
      ? Number(latestFis.pressionFiscale) - Number(firstFis.pressionFiscale)
      : null;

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
              href="/climat-des-affaires"
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-[#111111] hover:bg-[#00853f]/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.climat.title1} {t.climat.title2}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative h-[50vh] min-h-[400px] overflow-hidden flex items-center">
        <img
          src="/sn.2.jpg"
          alt="Climat des affaires au Sénégal"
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
            <Link
              href="/climat-des-affaires"
              className="text-xs font-bold tracking-[0.2em] text-[#fdef42] uppercase mb-4 flex items-center gap-2 hover:gap-3 transition-all"
            >
              <span className="w-8 h-px bg-[#fdef42]" />
              {t.fiscalite.eyebrow}
            </Link>
            <h1 className="font-poppins text-4xl sm:text-5xl lg:text-7xl font-black leading-[1.05] mb-4">
              {t.fiscalite.title1}
              <br />
              {t.fiscalite.title2}
            </h1>
            <p className="text-lg text-white/80 leading-relaxed max-w-lg">
              {t.fiscalite.heroDesc}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contenu */}
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16 lg:py-24">
        <div className="mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2 flex items-center gap-3"
          >
            <Briefcase className="w-8 h-8 text-[#00853f]" />
            {t.fiscalite.secTitle}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.fiscalite.secDesc}
          </p>
        </div>

        {/* Headline stats */}
        {latestFis && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            <StatCard
              label={t.pages.fiscalite.kpiPression(latestFis.annee)}
              value={`${latestFis.pressionFiscale}%`}
              sub={t.pages.fiscalite.subPib}
              change={evolPression !== null ? String(evolPression.toFixed(1)) : null}
              changeLabel={t.pages.fiscalite.depuis(firstFis?.annee ?? "")}
            />
            <StatCard
              label={t.pages.fiscalite.kpiImpots}
              value={fmtCompact(latestFis.impots)}
              sub={t.pages.macro.mFcfa}
            />
            <StatCard
              label={t.pages.fiscalite.kpiSubventions}
              value={fmtCompact(latestFis.subventions)}
              sub={t.pages.macro.mFcfa}
            />
            <StatCard
              label={t.pages.fiscalite.kpiPartSub}
              value={
                latestFis.impots
                  ? `${((latestFis.subventions / latestFis.impots) * 100).toFixed(1)}%`
                  : "—"
              }
              sub={t.pages.fiscalite.soutien}
            />
          </div>
        )}

        {/* Split 1 : Pression fiscale */}
        {fiscalite.length > 0 && latestFis && (
          <SplitSection
            eyebrow={t.fiscalite.eyebrow}
            title={t.pages.fiscalite.titres.moderation}
            text={
              <>
                <Md
                  text={t.pages.fiscalite.fisT1({
                    annee: latestFis.annee,
                    impots: fmt(latestFis.impots),
                    pression: String(latestFis.pressionFiscale),
                  })}
                />
                <Md
                  text={t.pages.fiscalite.fisT2({
                    subventions: fmt(latestFis.subventions),
                    ratio: ((latestFis.subventions / latestFis.impots) * 100).toFixed(1),
                  })}
                />
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={fiscalite} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                    <XAxis dataKey="annee" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(v: any) => `${v}%`}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Line
                      type="monotone"
                      dataKey="pressionFiscale"
                      stroke="#00853f"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#00853f" }}
                      name={t.pages.fiscalite.series.pression}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* Split 2 : Impôts vs Subventions */}
        {fiscalite.length > 0 && latestFis && (
          <SplitSection
            eyebrow={t.pages.fiscalite.titres.prelevements}
            title={t.pages.fiscalite.titres.impotsSubventions}
            reverse
            text={
              <>
                <Md
                  text={t.pages.fiscalite.impotsT1({
                    impots: fmtCompact(latestFis.impots),
                    annee: latestFis.annee,
                  })}
                />
                <Md
                  text={t.pages.fiscalite.impotsT2({
                    subventions: fmtCompact(latestFis.subventions),
                  })}
                />
              </>
            }
            visual={
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={fiscalite} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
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
                      dataKey="impots"
                      stackId="1"
                      stroke="#00853f"
                      fill="url(#areaGreen)"
                      name={t.pages.fiscalite.series.impots}
                    />
                    <Area
                      type="monotone"
                      dataKey="subventions"
                      stackId="1"
                      stroke="#e0a800"
                      fill="#e0a80033"
                      name={t.pages.fiscalite.series.subventions}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            }
          />
        )}

        {/* ============ BLOC : Prix & inflation ============ */}
        <div className="mt-20 mb-12 pt-12 border-t border-black/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.fiscalite.prixTitle}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.fiscalite.prixDesc}
          </p>
        </div>

        {/* Split : IPPI (prix industriels) */}
        <SplitSection
          eyebrow="Prix à la production (IPPI)"
          title={t.pages.fiscalite.titres.ippi}
          text={
            <>
              <Md text={t.pages.fiscalite.ippiT1} />
              <p className="text-sm text-[#666]">{t.pages.fiscalite.ippiT2}</p>
            </>
          }
          visual={<IppiChart />}
        />

        {/* Split : IHPC (inflation consommateur) */}
        <SplitSection
          eyebrow="Inflation (IHPC)"
          title={t.pages.fiscalite.titres.ihpc}
          reverse
          text={
            <>
              <Md text={t.pages.fiscalite.ihpcT1} />
              <p className="text-sm text-[#666]">{t.pages.fiscalite.ihpcT2}</p>
            </>
          }
          visual={<IhpcChart />}
        />

        {/* ============ BLOC : Ressource eau ============ */}
        <div className="mt-20 mb-12 pt-12 border-t border-black/10">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="font-poppins text-3xl sm:text-4xl font-black text-[#111111] mb-2"
          >
            {t.fiscalite.eauTitle}
          </motion.h2>
          <p className="text-[#666] text-lg">
            {t.fiscalite.eauDesc}
          </p>
        </div>

        {/* Split : Eau (SENEAU) */}
        <SplitSection
          eyebrow="Production & ventes d'eau (SENEAU)"
          title={t.pages.fiscalite.titres.eau}
          text={
            <>
              <Md text={t.pages.fiscalite.eauT1} />
              <p className="text-sm text-[#666]">{t.pages.fiscalite.eauT2}</p>
            </>
          }
          visual={<EauChart />}
        />
      </div>
    </div>
  );
}

// ============================================================
// Composant : StatCard — carte KPI d'en-tête (variation en
// points de %, contrairement à la version de /macro)
// ============================================================
function StatCard({
  label,
  value,
  sub,
  change,
  changeLabel,
}: {
  label: string;
  value: string;
  sub?: string;
  change?: string | null;
  changeLabel?: string;
}) {
  return (
    <div className="p-5 rounded-2xl bg-white border border-black/5">
      <p className="text-xs font-bold uppercase tracking-wider text-[#666] mb-2">
        {label}
      </p>
      <div className="flex items-baseline gap-2">
        <span className="font-poppins text-2xl font-black text-[#111]">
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
            {Number(change) > 0 ? "+" : ""}
            {change} pts
          </span>
          <span className="text-[#666]">{changeLabel}</span>
        </div>
      )}
    </div>
  );
}
