"use client";

import Link from "next/link";
import { ArrowLeft, Bot } from "lucide-react";
import Logo from "@/components/Logo";
import ChatPanel from "@/components/ia/ChatPanel";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

// ============================================================
// Page Assistant IA (/ia)
// Layout plein écran : header sticky + zone de chat.
// Le header contient le sélecteur de langue de l'application
// (FR / EN / 中文) : il traduit l'interface ET force la langue
// des réponses de l'assistant (FR = comportement normal,
// langue de la question).
// ============================================================

export default function IaPage() {
  const { t } = useI18n();

  return (
    <div className="flex flex-col h-screen bg-[#f5f5f0] overflow-hidden">
      {/* Header */}
      <header className="sticky top-0 z-[500] glass-nav py-3 shadow-sm shrink-0">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <Logo size={36} />
            <span className="font-poppins text-xl font-extrabold tracking-wider uppercase text-[#111111]">
              Invest<span className="text-[#00853f]">SN</span>
            </span>
          </Link>

          <div className="flex items-center gap-3 min-w-0">
            <span className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00853f]/10 text-[#00853f] text-xs font-semibold">
              <Bot className="w-3.5 h-3.5" />
              {t.ia.assistant}
            </span>

            {/* Sélecteur de langue de l'application (interface + assistant) */}
            <LanguageSwitcher />

            <Link
              href="/"
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-[#111111] hover:bg-[#00853f]/10 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{t.nav.accueil}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Zone de chat (occupe le reste de l'écran) */}
      <main className="flex-1 min-h-0">
        <ChatPanel />
      </main>
    </div>
  );
}
