"use client";

// ============================================================
// HUB CLIMAT DES AFFAIRES (/climat-des-affaires)
// ------------------------------------------------------------
// Page intermédiaire : un hero + une grille de grandes cartes
// thématiques. Seule la carte "Fiscalité & finances publiques"
// est active (lien vers /climat-des-affaires/fiscalite) ;
// la seconde est un placeholder "bientôt disponible".
// Pour ajouter une thématique : compléter BLOCS ci-dessous
// (title, description, href, image, disponible: true).
// ============================================================

import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import Logo from "@/components/Logo";
import { motion } from "framer-motion";
import { useI18n } from "@/lib/i18n/context";
import LanguageSwitcher from "@/components/LanguageSwitcher";

// Deux grands blocs du hub. Le second est un placeholder :
// renseignez href/image quand les infos seront prêtes
// (textes traduits : t.climat.bloc1* et t.climat.bientot*).
const BLOCS = [
  { href: "/climat-des-affaires/fiscalite", image: "/sn.2.jpg", disponible: true },
  { href: null, image: null, disponible: false },
];

export default function ClimatHubPage() {
  const { t } = useI18n();
  // Textes du bloc 1 (actif) et du bloc 2 (placeholder), par index
  const blocTexts = [
    { title: t.climat.bloc1Title, desc: t.climat.bloc1Desc },
    { title: t.climat.bientot, desc: t.climat.bientotDesc },
  ];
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
      <section className="relative h-[45vh] min-h-[340px] overflow-hidden flex items-center">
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
            <span className="text-xs font-bold tracking-[0.2em] text-[#fdef42] uppercase mb-4 flex items-center gap-2">
              <span className="w-8 h-px bg-[#fdef42]" />
              {t.climat.eyebrow}
            </span>
            <h1 className="font-poppins text-4xl sm:text-5xl lg:text-7xl font-black leading-[1.05] mb-4">
              {t.climat.title1}
              <br />
              {t.climat.title2}
            </h1>
            <p className="text-lg text-white/80 leading-relaxed max-w-lg">
              {t.climat.heroDesc}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Deux grands blocs */}
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-16 lg:py-24">
        <div className="grid md:grid-cols-2 gap-8">
          {BLOCS.map((bloc, i) => {
            const inner = (
              <>
                <div className="relative h-56 sm:h-64 overflow-hidden">
                  {bloc.image ? (
                    <img
                      src={bloc.image}
                      alt={blocTexts[i].title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#e8e8e0] to-[#d5d5cb] flex items-center justify-center">
                      <Clock className="w-12 h-12 text-[#999]" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-6 right-6">
                    <h2 className="font-poppins text-2xl sm:text-3xl font-black text-white leading-tight">
                      {blocTexts[i].title}
                    </h2>
                  </div>
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-[#666] leading-relaxed mb-6">
                    {blocTexts[i].desc}
                  </p>
                  {bloc.disponible ? (
                    <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#00853f]">
                      {t.climat.explorer}
                      <span className="transition-transform duration-300 group-hover:translate-x-1">
                        →
                      </span>
                    </span>
                  ) : (
                    <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#999]">
                      <Clock className="w-4 h-4" />
                      {t.climat.bientot}
                    </span>
                  )}
                </div>
              </>
            );

            const cardClass = `flex flex-col rounded-3xl overflow-hidden border transition-all duration-300 ${
              bloc.disponible
                ? "bg-white border-black/5 shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer group"
                : "bg-white/60 border-black/5 opacity-75"
            }`;

            return (
              <motion.div
                key={blocTexts[i].title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.15 }}
              >
                {bloc.disponible && bloc.href ? (
                  <Link href={bloc.href} className={cardClass}>
                    {inner}
                  </Link>
                ) : (
                  <div className={cardClass} aria-disabled="true">
                    {inner}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
