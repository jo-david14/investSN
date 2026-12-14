"use client";

// ============================================================
// InvestSN — Contexte i18n
// ------------------------------------------------------------
// Fournit la langue active (fr/en/zh, persistée en localStorage)
// et le dictionnaire correspondant à toute l'application.
// Usage : const { t, lang, setLang } = useI18n();
//   t.nav.accueil, t.home.hero1, … (t = dictionnaire complet)
// Note : la langue est lue dans localStorage APRÈS le montage
// (pas d'accès à window pendant le SSR) — un bref flash en
// français est possible au premier chargement, sans erreur
// d'hydratation.
// ============================================================

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DICTIONARIES, type Dict, type Lang } from "./dictionaries";

const STORAGE_KEY = "investsn-lang";

type I18nContextValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dict;
};

const I18nContext = createContext<I18nContextValue>({
  lang: "fr",
  setLang: () => {},
  t: DICTIONARIES.fr,
});

function isLang(v: string | null): v is Lang {
  return v === "fr" || v === "en" || v === "zh";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  // Au montage : restaurer la préférence sauvegardée
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved) && saved !== "fr") setLangState(saved);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t: DICTIONARIES[lang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
