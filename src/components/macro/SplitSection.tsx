"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  eyebrow?: string;
  title?: string;
  text: ReactNode;
  visual: ReactNode;
  reverse?: boolean;
};

/**
 * Section éditoriale "split" : texte d'un côté, visuel de l'autre.
 * Alterne gauche/droite avec reverse.
 */
export default function SplitSection({
  eyebrow,
  title,
  text,
  visual,
  reverse = false,
}: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center mb-16 lg:mb-24">
      {/* Texte */}
      <motion.div
        initial={{ opacity: 0, x: reverse ? 40 : -40 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className={reverse ? "lg:order-2" : "lg:order-1"}
      >
        {eyebrow && (
          <span className="text-xs font-bold tracking-[0.2em] text-[#00853f] uppercase mb-4 flex items-center gap-2">
            <span className="w-8 h-px bg-[#00853f]" />
            {eyebrow}
          </span>
        )}
        {title && (
          <h3 className="font-poppins text-2xl sm:text-3xl font-black text-[#111111] leading-tight mb-5">
            {title}
          </h3>
        )}
        <div className="text-base text-[#444] leading-relaxed space-y-4">
          {text}
        </div>
      </motion.div>

      {/* Visuel */}
      <motion.div
        initial={{ opacity: 0, x: reverse ? -40 : 40 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className={reverse ? "lg:order-1" : "lg:order-2"}
      >
        <div className="rounded-2xl bg-white border border-black/5 p-6 shadow-sm">
          {visual}
        </div>
      </motion.div>
    </div>
  );
}
