"use client";

// ============================================================
// InvestSN — Sélecteur de langue (pilule FR / EN / 中文)
// ------------------------------------------------------------
// Style "site international" : pilule blanche, option active en
// surbrillance. Change la langue de toute l'interface
// (persistée en localStorage) ET celle des réponses de
// l'assistant IA.
// Props :
//   • dark : rendu sur fond photo/sombre (navbar non scrollée)
//   • className : ajustement du conteneur parent si besoin
// ============================================================

import { useI18n } from "@/lib/i18n/context";
import type { Lang } from "@/lib/i18n/dictionaries";

const OPTIONS: { value: Lang; label: string }[] = [
  { value: "fr", label: "FR" },
  { value: "en", label: "EN" },
  { value: "zh", label: "中文" },
];

export default function LanguageSwitcher({
  dark = false,
  title,
}: {
  dark?: boolean;
  title?: string;
}) {
  const { lang, setLang } = useI18n();

  return (
    <div
      className={`flex items-center rounded-full p-1 gap-0.5 shrink-0 border transition-colors ${
        dark
          ? "bg-white/10 backdrop-blur-md border-white/20"
          : "bg-white border-black/10"
      }`}
      role="group"
      aria-label="Language / Langue / 语言"
      title={title ?? "FR / EN / 中文"}
    >
      {OPTIONS.map((o) => {
        const actif = lang === o.value;
        return (
          <button
            key={o.value}
            onClick={() => setLang(o.value)}
            lang={o.value}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all duration-200 ${
              actif
                ? dark
                  ? "bg-white text-[#111] shadow-sm"
                  : "bg-white text-[#111] shadow-sm ring-1 ring-black/5"
                : dark
                  ? "text-white/70 hover:text-white"
                  : "text-[#888] hover:text-[#111]"
            }`}
            aria-pressed={actif}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
