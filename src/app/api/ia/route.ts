// ============================================================
// InvestSN — Route API /api/ia (orchestrateur de l'assistant IA)
// ------------------------------------------------------------
// Délègue à l'AGENT LangChain (chain.ts) : le modèle choisit
// lui-même les tools de données, VOIT les résultats, puis rédige
// une réponse structurée. Cette route ne fait qu'encapsuler :
// validation du prompt, langue imposée éventuelle, erreurs.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { runAgent, type HistoryMsg } from "@/lib/ia/chain";
import type { IaResponse } from "@/lib/ia/types";

// Runtime Node.js (le SDK LangChain est pensé pour Node).
// Sur Vercel : maxDuration laisse le temps à la boucle agent.
export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const prompt: string = String(body?.prompt ?? "").trim();
    const history: HistoryMsg[] = Array.isArray(body?.history)
      ? body.history
      : [];
    // Langue imposée par le sélecteur du header (/ia) :
    // null/absent → comportement normal (langue de la question)
    const forcedLang: string | null =
      typeof body?.langue === "string" && body.langue.trim()
        ? body.langue.trim()
        : null;

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt manquant." },
        { status: 400 }
      );
    }

    // ---------------- BOUCLE AGENT ----------------
    const out = await runAgent(prompt, history, forcedLang);
    return NextResponse.json(out);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    console.error("[/api/ia] erreur :", message);
    return NextResponse.json(
      {
        type: "concept",
        intro: "Une erreur est survenue.",
        text: `Désolé, le traitement de votre demande a échoué (${message}). Vérifiez que la clé LLM_API_KEY est bien configurée.`,
      } satisfies IaResponse,
      { status: 500 }
    );
  }
}

// Interdiction de mettre en cache au niveau GET (sécurité)
export async function GET() {
  return NextResponse.json(
    { ok: true, service: "InvestSN Assistant IA" },
    { status: 200 }
  );
}
