"use client";

// ============================================================
// Un bloc de réponse IA : titre + KPI + graphique + texte
// d'interprétation.
// ============================================================

import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import type { ResponseBlock as Block } from "@/lib/ia/types";
import ChartRenderer from "./ChartRenderer";
import KpiCards from "./KpiCards";
import RichText from "./RichText";

type Props = { block: Block; index?: number };

export default function ResponseBlock({ block, index = 0 }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.08, 0.3) }}
      className="rounded-3xl bg-white border border-black/5 p-5 sm:p-6 shadow-sm"
    >
      {/* Titre */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-full bg-[#00853f]/10 text-[#00853f] flex items-center justify-center">
          <BarChart3 className="w-3.5 h-3.5" />
        </div>
        <h4 className="font-poppins text-lg font-bold text-[#111]">
          {block.title}
        </h4>
      </div>

      {/* KPI */}
      <div className="mb-4">
        <KpiCards kpis={block.kpis} />
      </div>

      {/* Graphique (sauf si type kpi seul) */}
      {block.chartType !== "kpi" && (
        <div className="mb-4">
          <ChartRenderer
            chartType={block.chartType}
            chartData={block.chartData}
            dataByKey={block.dataByKey}
            meta={block.meta}
          />
        </div>
      )}

      {/* Interprétation (rendu markdown léger : le LLM peut
          renvoyer du **gras** ou des puces) */}
      {block.interpretation && (
        <div className="text-sm text-[#333] leading-relaxed bg-[#f5f5f0] rounded-xl p-4">
          <RichText text={block.interpretation} />
        </div>
      )}

      {/* Source */}
      {block.meta?.source && (
        <p className="mt-3 text-[11px] text-[#999] italic">
          Source : {String(block.meta.source)}
        </p>
      )}
    </motion.div>
  );
}
