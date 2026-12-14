// ============================================================
// InvestSN — Mini-renderer markdown pour les réponses de l'IA
// ------------------------------------------------------------
// Le LLM renvoie du markdown léger (gras, italique, titres,
// puces, listes numérotées, citations). Ce composant le rend en
// JSX stylé — sans dépendance externe. Non supporté : tableaux,
// code blocks, images (le prompt d'analyse ne les produit pas).
// Utilisé par ChatPanel (réponses "concept") et ResponseBlock
// (paragraphes d'interprétation).
// ============================================================

import type { ReactNode } from "react";

// ---- Inline : **gras**, *italique* → spans stylés ----
function renderInline(text: string, keyBase: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      return (
        <strong key={`${keyBase}-b${i}`} className="font-semibold text-[#111]">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
      return (
        <em key={`${keyBase}-i${i}`} className="italic">
          {p.slice(1, -1)}
        </em>
      );
    }
    return <span key={`${keyBase}-t${i}`}>{p}</span>;
  });
}

export default function RichText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const out: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushList = (key: string) => {
    if (!list) return;
    const items = list.items.map((it, j) => (
      <li key={j}>{renderInline(it, `${key}-li${j}`)}</li>
    ));
    out.push(
      list.ordered ? (
        <ol key={key} className="list-decimal pl-5 space-y-1 my-2">
          {items}
        </ol>
      ) : (
        <ul key={key} className="list-disc pl-5 space-y-1 my-2">
          {items}
        </ul>
      )
    );
    list = null;
  };

  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    const t = line.trim();

    // Titres markdown (# à ###)
    const heading = t.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushList(`l${i}`);
      out.push(
        <p
          key={`h${i}`}
          className="font-semibold text-[#111] mt-3 mb-1 first:mt-0"
        >
          {renderInline(heading[2], `h${i}`)}
        </p>
      );
      return;
    }

    // Citation (> ...)
    if (t.startsWith("> ")) {
      flushList(`l${i}`);
      out.push(
        <blockquote
          key={`q${i}`}
          className="border-l-2 border-[#00853f]/40 pl-3 my-2 text-[#555] italic"
        >
          {renderInline(t.slice(2), `q${i}`)}
        </blockquote>
      );
      return;
    }

    // Liste numérotée (1. / 1) ...)
    const ordered = t.match(/^(\d+)[.)]\s+(.*)$/);
    if (ordered) {
      if (!list || !list.ordered) {
        flushList(`l${i}`);
        list = { ordered: true, items: [] };
      }
      list.items.push(ordered[2]);
      return;
    }

    // Liste à puces (- / • / * )
    const bullet = t.match(/^[-•*]\s+(.*)$/);
    if (bullet) {
      if (!list || list.ordered) {
        flushList(`l${i}`);
        list = { ordered: false, items: [] };
      }
      list.items.push(bullet[1]);
      return;
    }

    // Ligne vide → séparation
    if (!t) {
      flushList(`l${i}`);
      return;
    }

    // Paragraphe simple
    flushList(`l${i}`);
    out.push(
      <p key={`p${i}`} className="my-1.5">
        {renderInline(t, `p${i}`)}
      </p>
    );
  });

  flushList("end");
  return <>{out}</>;
}
