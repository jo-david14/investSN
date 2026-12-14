"use client";

// ============================================================
// Interface de chat de l'assistant IA
// ------------------------------------------------------------
// Gestion complète de la conversation côté client :
//   - historique des messages (user / assistant)
//   - envoi du prompt + contexte (9 derniers tours) à /api/ia
//   - rendu des bulles : texte seul (concept) ou blocs
//     enrichis (graphiques + KPI) via <ResponseBlock>
//   - garde-fous : limite de questions (mode test), états
//     d'erreur réseau/serveur, indicateur "en train d'écrire"
// ============================================================

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Send, User, Sparkles, AlertCircle } from "lucide-react";
import type { IaResponse, ResponseBlock as Block } from "@/lib/ia/types";
import { useI18n } from "@/lib/i18n/context";
import { LANG_TO_LLM } from "@/lib/i18n/dictionaries";
import RichText from "./RichText";
import ResponseBlock from "./ResponseBlock";

// Un message de la conversation.
// user.text = prompt ; assistant.text = intro (data) ou texte
// complet (concept) ; blocks = graphiques éventuels.
interface Msg {
  role: "user" | "assistant";
  text: string; // user : le prompt ; assistant : intro ou texte concept
  blocks?: Block[];
  variant?: "data" | "concept";
  error?: boolean;
}

// Suggestions affichées à l'écran vide (questions types, traduites)
const SUGGESTION_KEYS = [0, 1, 2, 3, 4] as const;

export default function ChatPanel() {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  /** Langue forcée (sélecteur du header) : null en français →
   *  l'assistant suit alors la langue de la question. */
  const forcedLang = LANG_TO_LLM[lang];

  /**
   * Envoie le prompt à /api/ia et ajoute la réponse à l'historique.
   * L'historique transmis (sans les messages d'erreur, 9 derniers
   * tours) permet au modèle de comprendre le contexte de suivi
   * ("et par région ?", "plutôt en valeur"…).
   */
  async function send(text: string) {
    const prompt = text.trim();
    if (!prompt || loading) return;

    const userMsg: Msg = { role: "user", text: prompt };
    // Historique envoyé à l'API (derniers tours)
    const history = [...messages, userMsg]
      .filter((m) => !m.error)
      .slice(-9)
      .map((m) => ({
        role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
        text: m.text,
      }));

    setMessages((p) => [...p, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, history, langue: forcedLang }),
      });
      const data = (await res.json()) as IaResponse;

      if (!res.ok) {
        const msg: Msg = {
          role: "assistant",
          text:
            (data as any)?.text ||
            "Une erreur est survenue. Réessayez dans un instant.",
          variant: "concept",
          error: true,
        };
        setMessages((p) => [...p, msg]);
        return;
      }

      const assistantMsg: Msg =
        data.type === "concept"
          ? {
              role: "assistant",
              text: data.text || data.intro || "",
              variant: "concept",
            }
          : {
              role: "assistant",
              text: data.intro || "",
              blocks: data.blocks,
              variant: "data",
            };
      setMessages((p) => [...p, assistantMsg]);
    } catch {
      setMessages((p) => [
        ...p,
        {
          role: "assistant",
          text: "Connexion impossible au serveur. Vérifiez votre réseau et réessayez.",
          variant: "concept",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // Entrée = envoyer ; Maj+Entrée = saut de ligne
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  // Auto-resize du textarea
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 140) + "px";
  }, [input]);

  const empty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Zone messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {empty && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center pt-8"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#00853f]/10 text-[#00853f] mb-4">
                <Bot className="w-8 h-8" />
              </div>
              <h2 className="font-poppins text-2xl font-black text-[#111] mb-2">
                {t.ia.emptyTitle}
              </h2>
              <p className="text-[#666] mb-8 max-w-lg mx-auto">
                {t.ia.emptyDesc}
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {SUGGESTION_KEYS.map((k) => (
                  <button
                    key={k}
                    onClick={() => send(t.ia.suggestions[k])}
                    className="px-4 py-2 rounded-full bg-white border border-black/10 text-sm text-[#333] hover:border-[#00853f] hover:text-[#00853f] transition-colors"
                  >
                    {t.ia.suggestions[k]}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {messages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}

          {loading && <TypingBubble />}

          <div ref={scrollRef} />
        </div>
      </div>

      {/* Zone saisie */}
      <div className="border-t border-black/5 bg-white/80 backdrop-blur">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-end gap-2 bg-white rounded-2xl border border-black/10 focus-within:border-[#00853f] transition-colors px-3 py-2 shadow-sm">
            <textarea
              ref={taRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              disabled={loading}
              placeholder={t.ia.placeholder}
              className="flex-1 resize-none bg-transparent outline-none text-sm text-[#111] placeholder:text-[#999] py-1.5 max-h-[140px] disabled:opacity-50"
            />
            <button
              onClick={() => send(input)}
              disabled={!input.trim() || loading}
              className="shrink-0 w-10 h-10 rounded-xl bg-[#00853f] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#006e33] transition-colors"
              aria-label="Envoyer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-[#999] mt-1.5">
            {t.ia.disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}

// ---- Bulle message : verte à droite (user) ou blanche à gauche
// (assistant ; rouge si erreur, enrichie de blocs si data) ----
function MessageBubble({ msg }: { msg: Msg }) {
  const isUser = msg.role === "user";
  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end"
      >
        <div className="flex items-start gap-2 max-w-[85%]">
          <div className="bg-[#00853f] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm">
            {msg.text}
          </div>
          <div className="w-7 h-7 rounded-full bg-[#111] text-white flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5" />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-2"
    >
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
          msg.error ? "bg-[#e31b23]/10 text-[#e31b23]" : "bg-[#00853f]/10 text-[#00853f]"
        }`}
      >
        {msg.error ? <AlertCircle className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>
      <div className="flex-1 min-w-0 space-y-3">
        {msg.text && (
          <div className="text-sm text-[#111]">
            {msg.variant === "concept" ? (
              <div className="bg-white rounded-2xl rounded-tl-sm border border-black/5 px-4 py-3 leading-relaxed">
                <RichText text={msg.text} />
              </div>
            ) : (
              <p className="text-[#333] px-1">{msg.text}</p>
            )}
          </div>
        )}
        {msg.blocks?.map((b, i) => (
          <ResponseBlock key={i} block={b} index={i} />
        ))}
      </div>
    </motion.div>
  );
}

// ---- Indicateur de saisie ----
function TypingBubble() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-2"
    >
      <div className="w-7 h-7 rounded-full bg-[#00853f]/10 text-[#00853f] flex items-center justify-center shrink-0">
        <Sparkles className="w-4 h-4 animate-pulse" />
      </div>
      <div className="bg-white rounded-2xl rounded-tl-sm border border-black/5 px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-[#00853f]/40 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </motion.div>
  );
}
