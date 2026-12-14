"use client";

// ============================================================
// Carte choroplèthe — réutilise le composant SenegalMap (Leaflet)
// via import dynamique (ssr:false) car Leaflet est navigateur-only.
// ============================================================

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { fmtCompact } from "@/lib/ia/format";

// SenegalMap n'est chargé que côté client
const SenegalMap = dynamic(
  () => import("@/components/regions/SenegalMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center text-sm text-[#999]">
        Chargement de la carte…
      </div>
    ),
  }
);

// Interpolation linéaire entre deux couleurs hex
function lerpColor(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) =>
    Math.round(v + (pb[i] - v) * Math.max(0, Math.min(1, t)))
  );
  return (
    "#" +
    c.map((v) => v.toString(16).padStart(2, "0")).join("")
  );
}

type Props = {
  dataByKey: Record<string, number | null>;
  unit?: string;
};

export default function MapChart({ dataByKey, unit }: Props) {
  const [geo, setGeo] = useState<GeoJSON.FeatureCollection | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/senegal-regions.json")
      .then((r) => r.json())
      .then((d) => {
        if (alive) setGeo(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const vals = Object.values(dataByKey).filter(
    (v): v is number => v !== null && v !== undefined
  );
  const min = vals.length ? Math.min(...vals) : 0;
  const max = vals.length ? Math.max(...vals) : 1;

  const colorScale = (v: number | null): string => {
    if (v === null || v === undefined || Number.isNaN(v)) return "#e8eef0";
    const t = max > min ? (v - min) / (max - min) : 0.5;
    return lerpColor("#e8f5ee", "#00853f", t);
  };

  if (!geo) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-[#999]">
        Chargement de la carte…
      </div>
    );
  }

  return (
    <div className="h-[360px]">
      <SenegalMap
        geoData={geo}
        dataByRegion={dataByKey}
        selectedRegion={null}
        onSelectRegion={() => {}}
        colorScale={colorScale}
      />
      {/* Légende */}
      <div className="flex items-center justify-between mt-2 text-[11px] text-[#666]">
        <span>{min !== max ? `min : ${fmtCompact(min)}` : ""}</span>
        <div className="flex items-center gap-1">
          <span
            className="inline-block w-20 h-2 rounded-full"
            style={{
              background:
                "linear-gradient(to right, #e8f5ee, #00853f)",
            }}
          />
        </div>
        <span>{min !== max ? `max : ${fmtCompact(max)}${unit ? " " + unit : ""}` : ""}</span>
      </div>
    </div>
  );
}
