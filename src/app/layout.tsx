// ============================================================
// Layout racine de l'application (App Router)
// ------------------------------------------------------------
// Défini la structure HTML commune à TOUTES les pages :
//   - chargement des polices (Inter = texte courant,
//     Poppins = titres/identité via la classe .font-poppins)
//   - métadonnées SEO globales (titre + description)
//   - <body> avec la palette de base (fond beige, texte noir)
// Chaque page (page.tsx) vient s'insérer via {children}.
// ============================================================

import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n/context";

// Police de lecture, exposée en variable CSS --font-inter
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Police d'affichage (gras uniquement), variable CSS --font-poppins
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

// SEO : titre et description affichés dans les onglets / moteurs de recherche
export const metadata: Metadata = {
  title: "InvestSN — L'observatoire du climat des affaires au Sénégal",
  description:
    "InvestSN : la plateforme numérique qui révèle le climat des affaires au Sénégal à partir des données officielles de l'ANSD. Données macroéconomiques, régionales et sectorielles.",
};

/**
 * Composant de layout serveur : enveloppe chaque page.
 * Les variables de polices sont posées sur <html> pour que
 * Tailwind puisse les utiliser (--font-inter / --font-poppins).
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${poppins.variable} h-full antialiased`}
    >
      {/* suppressHydrationWarning : des extensions navigateur (Grammarly, etc.)
          injectent des attributs dans <body> avant l'hydratation React —
          inoffensif, mais déclenche un faux positif de mismatch. */}
      <body
        className="min-h-full flex flex-col bg-[#f5f5f0] text-[#111111]"
        suppressHydrationWarning
      >
        {/* Contexte i18n : langue active (FR/EN/中文) partagée par toutes les pages */}
        <I18nProvider>{children}</I18nProvider>

        {/* Dégradés SVG GLOBAUX pour les graphiques Recharts —
            définis une seule fois ici, référencés partout via
            fill="url(#...)" :
            • barGreen / barGreenH : barres verticales / horizontales
            • areaGreen / areaRed  : remplissage d'aires fondu */}
        <svg
          width="0"
          height="0"
          style={{ position: "absolute" }}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id="barGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1eab66" />
              <stop offset="100%" stopColor="#00853f" />
            </linearGradient>
            <linearGradient id="barGreenH" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#00853f" />
              <stop offset="100%" stopColor="#1eab66" />
            </linearGradient>
            <linearGradient id="areaGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00853f" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#00853f" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="areaRed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e31b23" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#e31b23" stopOpacity="0.02" />
            </linearGradient>
          </defs>
        </svg>
      </body>
    </html>
  );
}
