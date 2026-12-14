"use client";

// ============================================================
// PANNEAU RÉGION (overlay latéral) — détail d'une région cliquée
// ------------------------------------------------------------
// Glisse depuis la droite (framer-motion) et affiche :
//   - en-tête : emoji, nom, monument (données table `regions`)
//   - présentation éditoriale
//   - dernière valeur de l'indicateur courant (grande stat)
//   - mini graphique d'évolution (LineChart Recharts)
// Ne rend rien si `region` est null (AnimatePresence gère la
// sortie animée).
// ============================================================

import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { TOOLTIP_STYLE, AXIS_TICK, AXIS_TICK_SM } from "@/components/charts/chartTheme";
import { useI18n } from "@/lib/i18n/context";

// Infos éditoriales d'une région (table Supabase `regions`)
export type RegionInfo = {
  code: string;
  nom: string;
  emoji: string;
  presentation: string;
  monument: string;
};

// Un point de la série historique (null = donnée manquante)
export type TimelinePoint = {
  annee: number;
  valeur: number | null;
};

type Props = {
  region: RegionInfo | null;  // null → panneau fermé
  timeline: TimelinePoint[];  // série historique de l'indicateur
  indicatorLabel: string;     // libellé courant (ex. "Rendement arachide")
  unite: string;              // unité (t/ha, %, t…)
  onClose: () => void;
};

export default function RegionPanel({
  region,
  timeline,
  indicatorLabel,
  unite,
  onClose,
}: Props) {
  const { t } = useI18n();
  return (
    <AnimatePresence>
      {region && (
        <motion.div
          initial={{ x: "100%", opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="absolute top-0 right-0 h-full w-full sm:w-[380px] bg-white shadow-2xl z-[1000] flex flex-col overflow-hidden"
        >
          {/* Header avec emoji */}
          <div className="relative bg-[#00853f] p-6 text-white">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-6xl mb-3">{region.emoji}</div>
            <h2 className="font-poppins text-3xl font-black mb-1">
              {region.nom}
            </h2>
            <p className="text-sm text-white/80 flex items-center gap-1.5">
              📍 {region.monument}
            </p>
          </div>

          {/* Corps scrollable */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Présentation */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00853f] mb-2">
                {t.regions.presentation}
              </h3>
              <p className="text-sm text-[#444] leading-relaxed">
                {region.presentation}
              </p>
            </div>

            {/* Valeur actuelle : dernière année non nulle de la timeline */}
            {timeline.length > 0 && (
              <div className="p-4 rounded-xl bg-[#f5f5f0] border border-[#00853f]/15">
                <p className="text-xs text-[#666] uppercase tracking-wide mb-1">
                  {indicatorLabel}
                </p>
                <p className="font-poppins text-3xl font-black text-[#00853f]">
                  {(() => {
                    const latest = [...timeline]
                      .filter((d) => d.valeur !== null)
                      .sort((a, b) => b.annee - a.annee)[0];
                    if (!latest || latest.valeur === null)
                      return "N/A";
                    return `${Number(latest.valeur).toLocaleString("fr-FR", {
                      maximumFractionDigits: 1,
                    })} ${unite}`;
                  })()}
                </p>
                {(() => {
                  const latest = [...timeline]
                    .filter((d) => d.valeur !== null)
                    .sort((a, b) => b.annee - a.annee)[0];
                  if (!latest) return null;
                  return (
                    <p className="text-xs text-[#666] mt-1">
                      {t.regions.donneeRecente} ({latest.annee})
                    </p>
                  );
                })()}
              </div>
            )}

            {/* Mini graphique d'évolution (connectNulls pour traverser
                les années sans donnée) */}
            {timeline.length > 1 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#00853f] mb-3">
                  {t.regions.evolution}
                </h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={timeline}
                      margin={{ top: 5, right: 10, bottom: 5, left: -20 }}
                    >
                      <CartesianGrid strokeDasharray="4 4" stroke="#eaeae0" vertical={false} />
                      <XAxis
                        dataKey="annee"
                        tick={AXIS_TICK_SM} axisLine={false} tickLine={false}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={AXIS_TICK_SM} axisLine={false} tickLine={false}
                        width={50}
                      />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(v: any) =>
                          v !== null
                            ? `${Number(v).toLocaleString("fr-FR", {
                                maximumFractionDigits: 1,
                              })} ${unite}`
                            : "N/A"
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="valeur"
                        stroke="#00853f"
                        strokeWidth={2}
                        dot={{ r: 3, fill: "#00853f" }}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {timeline.length === 0 && (
              <div className="p-4 rounded-xl bg-gray-50 text-center text-sm text-gray-500">
                {t.regions.aucuneDonneeFiltre}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
