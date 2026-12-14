"use client";

// ============================================================
// InvestSN — Logo de marque (badge rond + nom)
// ------------------------------------------------------------
// Remplace l'ancienne icône drapeau : le logo officiel (public/
// logo.png) est affiché dans un badge rond blanc, lisible à la
// fois sur le hero sombre (navbar non scrollée) et sur fond clair.
// `size` : taille du badge en px (défaut 36).
// ============================================================

export default function Logo({ size = 36 }: { size?: number }) {
  return (
    <span
      className="rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0 transition-transform duration-300 group-hover:scale-110 shadow-sm"
      style={{ width: size, height: size }}
    >
      <img
        src="/logo.png"
        alt="Logo InvestSN"
        className="w-full h-full object-cover"
      />
    </span>
  );
}
