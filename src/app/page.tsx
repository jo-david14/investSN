"use client";

// ============================================================
// PAGE D'ACCUEIL (/) — vitrine d'InvestSN
// ------------------------------------------------------------
// Landing page 100 % client (animations framer-motion).
// Composition verticale :
//   1. Navbar          — navigation fixe, adaptative au scroll
//   2. HeroSection     — photo baobab plein écran + parallax
//   3. ModulesSection  — mosaïque "bento" des 5 modules + API
//   4. IdentitySection — bandeau éditorial (pirogues, "Teranga")
//   5. CTASection      — appel à l'action final
//   6. Footer          — liens + mentions
// Les modules sont définis dans MODULES (ci-dessous) et
// réutilisés par la mosaïque ET le footer.
// ============================================================

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import {
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  Map,
  BarChart3,
  Briefcase,
  Wheat,
  Bot,
  Code2,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import type { Dict } from "@/lib/i18n/dictionaries";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Logo from "@/components/Logo";

/* ============================================================
   DONNÉES STATIQUES (navigation + modules de la mosaïque)
   ============================================================ */

// Liens de la barre de navigation (desktop + mobile).
// `key` indexe le dictionnaire i18n (t.nav.*) ; href commençant
// par "/#" → ancre interne à la page d'accueil.
const NAV_LINKS = [
  { key: "regions", href: "/regions", icon: Map },
  { key: "macro", href: "/macro", icon: BarChart3 },
  { key: "climat", href: "/climat-des-affaires", icon: Briefcase },
  { key: "agri", href: "/agriculture-metaux", icon: Wheat },
  { key: "ia", href: "/ia", icon: Bot },
  { key: "api", href: "#api", icon: Code2 },
] as const;

// Les 6 cartes de la mosaïque "La plateforme" (structure seule :
// icône, image, lien). Les textes traduits viennent du
// dictionnaire t.home.modules — l'ORDRE doit rester aligné.
const MODULES = [
  { id: "regions", icon: Map, image: "/sn.4.jpg", href: "/regions" },
  { id: "macro", icon: BarChart3, image: "/sn.3.jpg", href: "/macro" },
  { id: "climat", icon: Briefcase, image: "/sn.2.jpg", href: "/climat-des-affaires" },
  { id: "agriculture", icon: Wheat, image: "/sn.1.jpg", href: "/agriculture-metaux" },
  { id: "ia", icon: Bot, image: null, href: "/ia" },
  { id: "api", icon: Code2, image: null, href: null },
];

/* ============================================================
   NAVBAR — fixe, devient "verre dépoli" après 80 px de scroll.
   Deux rendus : liens desktop (lg:) ou menu déroulant mobile.
   ============================================================ */
function Navbar() {
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);   // true dès que l'utilisateur descend (> 80 px)
  const [mobileOpen, setMobileOpen] = useState(false); // menu hamburger (mobile)

  // Écoute le scroll (passive: true → n'bloque pas le rendu)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "glass-nav py-3 shadow-sm"
          : "bg-gradient-to-b from-black/60 via-black/20 to-transparent py-5 text-white"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between">
        <a href="#hero" className="flex items-center gap-2 group">
          <Logo size={36} />
          <span
            className={`font-poppins text-xl font-extrabold tracking-wider uppercase ${
              scrolled ? "text-[#111111]" : "text-white"
            }`}
          >
            Invest<span className="text-[#00853f]">SN</span>
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const isInternal = link.href.startsWith("/#");
            const content = (
              <>
                <Icon className="w-3.5 h-3.5" />
                {t.nav[link.key]}
                <span className="absolute left-0 bottom-[-4px] w-0 h-[2px] bg-[#00853f] transition-all duration-300 group-hover:w-full" />
              </>
            );
            const cls = `text-sm font-medium tracking-wide transition-colors duration-300 hover:text-[#00853f] relative group flex items-center gap-1.5 ${
              scrolled ? "text-[#111111]" : "text-white/90"
            }`;
            return isInternal ? (
              <a key={link.key} href={link.href} className={cls}>
                {content}
              </a>
            ) : (
              <Link key={link.key} href={link.href} className={cls}>
                {content}
              </Link>
            );
          })}
        </nav>

        {/* Logo + sélecteur de langue (le bouton Explorer a été retiré :
            redondant avec les liens de navigation) */}
        <div className="flex items-center gap-3">
          <LanguageSwitcher dark={!scrolled} />

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`lg:hidden p-2 rounded-lg ${
              scrolled ? "text-[#111111]" : "text-white"
            }`}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden glass-nav border-t border-black/5 px-6 py-6 shadow-xl"
          >
            <div className="flex flex-col gap-4">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                const cls = "text-base font-medium text-[#111111] hover:text-[#00853f] py-1 border-b border-black/5 flex items-center gap-2";
                const inner = (
                  <>
                    <Icon className="w-4 h-4 text-[#00853f]" />
                    {t.nav[link.key]}
                  </>
                );
                return link.href.startsWith("/#") ? (
                  <a
                    key={link.key}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cls}
                  >
                    {inner}
                  </a>
                ) : (
                  <Link
                    key={link.key}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cls}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ============================================================
   HERO — image baobab plein écran avec effet parallax
   (l'image défile moins vite que la page et le texte se dissout)
   ============================================================ */
function HeroSection() {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  // Parallax : l'image bouge lentement + le texte se dissout
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);
  const textY = useTransform(scrollYProgress, [0, 0.4], [0, -80]);

  return (
    <section
      id="hero"
      ref={ref}
      className="relative w-full h-screen overflow-hidden"
    >
      {/* Image baobab avec parallax */}
      <motion.div
        style={{ y: imageY, scale: imageScale }}
        className="absolute inset-0 w-full h-[120%]"
      >
        <img
          src="/baobab.jpg"
          alt="Baobab, arbre emblématique du Sénégal"
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Overlay dégradé */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40 pointer-events-none" />

      {/* Texte */}
      <motion.div
        style={{ opacity: textOpacity, y: textY }}
        className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center text-white px-6"
      >
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs md:text-sm font-medium tracking-widest uppercase mb-6"
        >
          <Sparkles className="w-4 h-4 text-[#fdef42]" />
          {t.home.badge}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="font-poppins text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black tracking-tight leading-none uppercase mb-6 drop-shadow-lg"
        >
          Invest<span className="text-[#00853f]">SN</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="max-w-2xl text-base sm:text-lg md:text-xl text-gray-200 font-light leading-relaxed mb-10"
        >
          {t.home.hero1}
          <br className="hidden sm:block" />
          {t.home.hero2}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <a
            href="#impact"
            className="px-8 py-4 bg-white text-[#111111] rounded-full font-bold text-sm tracking-wide hover:bg-[#00853f] hover:text-white transition-all duration-300 shadow-lg flex items-center gap-2 group"
          >
            {t.home.btnExplorer}
            <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </a>
          <a
            href="#identity"
            className="px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-full font-bold text-sm tracking-wide border border-white/30 hover:bg-white/20 transition-all duration-300"
          >
            {t.home.btnSavoir}
          </a>
        </motion.div>
      </motion.div>

      {/* Indicateur scroll */}
      <motion.div
        style={{ opacity: textOpacity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/70 flex flex-col items-center gap-2"
      >
        <span className="text-xs uppercase tracking-widest">{t.nav.defilez}</span>
        <ChevronDown className="w-5 h-5 animate-bounce" />
      </motion.div>
    </section>
  );
}

/* ============================================================
   MODULES — Mosaïque / Bento grid
   ============================================================ */
/* ============================================================
   MODULES — mosaïque "bento grid" des 6 modules de la plateforme
   (4 colonnes × 3 lignes ; chaque carte = un lien vers une page)
   ============================================================ */
function ModulesSection() {
  const { t } = useI18n();
  return (
    <section id="modules" className="relative bg-[#f5f5f0] py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mb-16"
        >
          <span className="text-xs font-bold tracking-[0.2em] text-[#00853f] uppercase mb-4 flex items-center gap-2">
            <span className="w-8 h-px bg-[#00853f]" />
            {t.home.plateforme}
          </span>
          <h2 className="font-poppins text-4xl sm:text-5xl lg:text-6xl font-black text-[#111111] leading-[1.05] mb-4">
            {t.home.modulesTitle1}
            <br />
            {t.home.modulesTitle2}
          </h2>
          <p className="text-[#666666] text-lg max-w-xl">
            {t.home.modulesDesc}
          </p>
        </motion.div>

        {/* Mosaïque / Bento */}
        <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-[180px] md:auto-rows-[220px] gap-4 md:gap-5">
          {/* Bento 4×3 — 6 modules */}
          {/* Régions — grande carte image (ancre 2×2) */}
          <ModuleCard
            module={MODULES[0]}
            text={t.home.modules[0]}
            className="col-span-2 row-span-2"
            showImage
          />
          {/* Macroéconomie — image pont */}
          <ModuleCard module={MODULES[1]} text={t.home.modules[1]} className="col-span-2" showImage />
          {/* Climat des affaires — image */}
          <ModuleCard module={MODULES[2]} text={t.home.modules[2]} className="col-span-2" showImage />
          {/* Agriculture & Métaux — image pirogue */}
          <ModuleCard module={MODULES[3]} text={t.home.modules[3]} className="col-span-2" showImage />
          {/* IA — carte sombre */}
          <ModuleCard module={MODULES[4]} text={t.home.modules[4]} className="bg-[#111111] text-white" />
          {/* API — carte verte */}
          <ModuleCard
            module={MODULES[5]}
            text={t.home.modules[5]}
            className="bg-[#00853f] text-white"
          />
        </div>
      </div>
    </section>
  );
}

/**
 * Carte de module réutilisable pour la mosaïque.
 * 3 variantes de rendu selon les props :
 *   - showImage    : photo de fond + texte blanc sur dégradé
 *   - fond sombre  : className contient "bg-[#111111]"
 *   - fond vert    : className contient "bg-[#00853f]"
 * `module` = structure (icône/image/lien) ; `text` = libellés i18n.
 */
function ModuleCard({
  module: mod,
  text,
  className = "",
  showImage = false,
}: {
  module: (typeof MODULES)[number];
  text: Dict["home"]["modules"][number];
  className?: string;
  showImage?: boolean;
}) {
  const Icon = mod.icon;
  const isDark = className.includes("bg-[#111111]");
  const isGreen = className.includes("bg-[#00853f]");

  return (
    <motion.a
      href={mod.href ? mod.href : `#${mod.id}`}
      id={mod.id}
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      whileHover={{ y: -6 }}
      className={`group relative rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-shadow duration-300 flex flex-col justify-end p-5 md:p-6 ${
        showImage ? "" : isDark || isGreen ? className : "bg-white " + className
      } ${showImage ? className : ""}`}
    >
      {/* Image de fond */}
      {showImage && mod.image && (
        <>
          <img
            src={mod.image}
            alt={text.title}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        </>
      )}

      {/* Contenu */}
      <div className="relative z-10">
        {showImage ? (
          <>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#fdef42]">
                {text.stat}
              </span>
            </div>
            <h3 className="font-poppins text-lg md:text-2xl font-bold text-white leading-tight">
              {text.title}
            </h3>
            <p className="text-xs md:text-sm text-white/70 mt-1 line-clamp-2">
              {text.desc}
            </p>
          </>
        ) : (
          <>
            <Icon
              className={`w-8 h-8 mb-3 ${
                isDark ? "text-[#00853f]" : isGreen ? "text-white" : "text-[#00853f]"
              }`}
            />
            <h3
              className={`font-poppins text-base md:text-lg font-bold leading-tight ${
                isDark || isGreen ? "text-white" : "text-[#111111]"
              }`}
            >
              {text.title}
            </h3>
            <p
              className={`text-xs mt-1 line-clamp-2 ${
                isDark ? "text-white/60" : isGreen ? "text-white/80" : "text-[#666666]"
              }`}
            >
              {text.desc}
            </p>
          </>
        )}
      </div>

      {/* Flèche au hover */}
      <ArrowUpRight
        className={`absolute top-4 right-4 w-5 h-5 opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-x-2 group-hover:translate-x-0 ${
          showImage || isDark || isGreen ? "text-white" : "text-[#00853f]"
        }`}
      />
    </motion.a>
  );
}

/* ============================================================
   SECTION IDENTITÉ — bandeau plein écran (pirogues) avec le
   message éditorial "Une nation, une économie, une vision"
   ============================================================ */
function IdentitySection() {
  const { t } = useI18n();
  return (
    <section
      id="identity"
      className="relative h-svh min-h-[600px] overflow-hidden flex items-center"
    >
      <div className="absolute inset-0">
        <img
          src="/sn.1.jpg"
          alt="Pirogues sur la côte sénégalaise"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/20" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 w-full">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-2xl text-white"
        >
          <span className="text-xs font-bold tracking-[0.2em] text-[#fdef42] uppercase mb-6 flex items-center gap-2">
            <span className="w-8 h-px bg-[#fdef42]" />
            {t.home.teranga}
          </span>
          <h2 className="font-poppins text-4xl sm:text-5xl lg:text-7xl font-black leading-[1.05] mb-6">
            {t.home.identityTitle1}
            <br />
            {t.home.identityTitle2}
            <br />
            <span className="text-[#fdef42]">{t.home.identityTitle3}</span>
          </h2>
          <p className="text-neutral-200 text-lg leading-relaxed mb-10 max-w-xl">
            {t.home.identityText}
          </p>

          <div className="flex items-center gap-2 rounded-full overflow-hidden shadow-lg w-fit">
            <div className="w-14 h-3.5 bg-[#00853f]" />
            <div className="w-14 h-3.5 bg-[#fdef42]" />
            <div className="w-14 h-3.5 bg-[#e31b23]" />
            <span className="ml-4 text-sm font-medium text-white/80 tracking-wider">
              {t.home.republique}
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ============================================================
   CTA FINAL — bloc vert (couleur du drapeau) invitant à explorer
   ============================================================ */
function CTASection() {
  const { t } = useI18n();
  return (
    <section className="relative bg-[#00853f] py-20 md:py-28 overflow-hidden">
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#fdef42]/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="relative max-w-4xl mx-auto px-6 text-center text-white">
        <h2 className="font-poppins text-3xl sm:text-4xl lg:text-5xl font-black mb-6">
          {t.home.ctaTitle}
        </h2>
        <p className="text-white/80 text-lg mb-10 max-w-xl mx-auto">
          {t.home.ctaText}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="#modules"
            className="px-8 py-4 bg-white text-[#00853f] rounded-full font-bold text-sm tracking-wide hover:bg-[#111111] hover:text-white transition-all duration-300 shadow-lg flex items-center gap-2 group justify-center"
          >
            {t.home.ctaBtn1}
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </a>
          <a
            href="#api"
            className="px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-full font-bold text-sm tracking-wide border border-white/30 hover:bg-white/20 transition-all duration-300"
          >
            {t.home.ctaBtn2}
          </a>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FOOTER — 3 colonnes (marque, modules, à propos) + copyright
   ============================================================ */
function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-[#111111] text-white pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-white/10">
          <div className="lg:col-span-5 flex flex-col items-start">
            <div className="flex items-center gap-2 mb-6">
              <Logo size={32} />
              <span className="font-poppins text-2xl font-extrabold uppercase tracking-widest">
                Invest<span className="text-[#00853f]">SN</span>
              </span>
            </div>
            <p className="text-neutral-400 text-sm leading-relaxed mb-6 max-w-sm font-light">
              {t.home.footerDesc}
            </p>
            <p className="text-xs text-[#00853f] font-semibold">
              {t.home.dakar}
            </p>
          </div>

          <div className="lg:col-span-4">
            <h4 className="font-poppins text-sm font-bold uppercase tracking-wider text-white mb-5">
              {t.home.footerModules}
            </h4>
            <ul className="space-y-3 text-sm text-neutral-400 font-light">
              {MODULES.map((m, i) => (
                <li key={m.id}>
                  <a
                    href={`#${m.id}`}
                    className="hover:text-white transition-colors"
                  >
                    {t.home.modules[i].title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="font-poppins text-sm font-bold uppercase tracking-wider text-white mb-5">
              {t.home.footerAbout}
            </h4>
            <ul className="space-y-3 text-sm text-neutral-400 font-light">
              <li>
                <a href="#identity" className="hover:text-white transition-colors">
                  {t.home.footerMission}
                </a>
              </li>
              <li>
                <span className="cursor-default">ANSD — Statistiques officielles</span>
              </li>
              <li>
                <span className="cursor-default">Dakar · Sénégal</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 gap-4">
          <p>
            © {new Date().getFullYear()} InvestSN — {t.home.copyright}
          </p>
          <div className="flex items-center gap-1 rounded-full overflow-hidden">
            <div className="w-6 h-2 bg-[#00853f]" />
            <div className="w-6 h-2 bg-[#fdef42]" />
            <div className="w-6 h-2 bg-[#e31b23]" />
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ============================================================
   PAGE — assemble les sections dans l'ordre de la landing
   ============================================================ */
export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <ModulesSection />
        <IdentitySection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
