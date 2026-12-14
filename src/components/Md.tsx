"use client";

// ============================================================
// InvestSN — Rendu de texte avec marqueurs **gras**
// ------------------------------------------------------------
// Les paragraphes d'analyse traduits (dictionnaire i18n) sont des
// gabarits avec des chiffres interpolés ; le gras y est marqué
// par **...** (mini-markdown) car les dictionnaires ne peuvent
// pas contenir de JSX. <Md> transforme ces marqueurs en <strong>
// accentués (vert Sénégal), comme les anciens JSX inline.
// ============================================================

import type { ReactNode } from "react";

export default function Md({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  const out: ReactNode[] = parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="text-[#00853f]">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    )
  );
  return <>{out}</>;
}
