"use client";

// ============================================================
// CARTE DU SÉNÉGAL (Leaflet) — choroplèthe par région
// ------------------------------------------------------------
// Composant bas niveau réutilisé par /regions ET par l'assistant
// IA (via MapChart). Reçoit tout de l'extérieur (données,
// échelle de couleur, sélection) : il ne fait que le rendu.
//   - Init : carte centrée sur le Sénégal + fond CARTO clair
//   - Rendu : couche GeoJSON recolorée à chaque changement de
//     data/sélection ; survol = surlignage, clic = sélection
// Le mapping nom GeoJSON ↔ code base se fait via GEOJSON_TO_DB.
// ============================================================

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { GEOJSON_TO_DB, DB_TO_GEOJSON } from "@/lib/regions";

type Props = {
  geoData: GeoJSON.FeatureCollection;      // contours des 14 régions
  dataByRegion: Record<string, number | null>; // { "DAKAR": 12.3, ... }
  selectedRegion: string | null;           // code région sélectionnée
  onSelectRegion: (dbCode: string) => void; // callback de clic
  colorScale: (value: number | null) => string; // échelle fournie par le parent
};

export default function SenegalMap({
  geoData,
  dataByRegion,
  selectedRegion,
  onSelectRegion,
  colorScale,
}: Props) {
  // Références stables entre les rendus : instance de la carte et
  // de la couche GeoJSON (Leaflet est impératif, pas déclaratif)
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.GeoJSON | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Init de la carte UNE seule fois (montage du composant)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [14.5, -14.5],
      zoom: 6,
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // (Re)rendre la couche GeoJSON quand les données/sélection changent :
  // on supprime l'ancienne couche puis on en ajoute une nouvelle
  // (plus simple que de re-styler chaque polygone individuellement)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Supprimer l'ancienne couche
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }

    // Style d'un polygone : couleur = valeur via l'échelle ;
    // région sélectionnée → contour noir épais
    const style = (feature?: GeoJSON.Feature) => {
      const geoName = feature?.properties?.["adm1_name"] as string;
      const dbCode = GEOJSON_TO_DB[geoName];
      const value = dbCode ? dataByRegion[dbCode] ?? null : null;
      const isSelected = dbCode === selectedRegion;

      return {
        fillColor: colorScale(value),
        weight: isSelected ? 3 : 1,
        opacity: 1,
        color: isSelected ? "#111111" : "#ffffff",
        dashArray: isSelected ? "" : "",
        fillOpacity: value === null ? 0.15 : 0.75,
      };
    };

    // Interactions par polygone : survol (surlignage + premier plan),
    // sortie (restauration du style), clic (sélection de la région)
    const onEachFeature = (feature: GeoJSON.Feature, layer: L.Layer) => {
      const geoName = feature.properties?.["adm1_name"] as string;
      const dbCode = GEOJSON_TO_DB[geoName];
      const value = dbCode ? dataByRegion[dbCode] ?? null : null;

      const layerElement = layer as L.Path;

      layerElement.on({
        mouseover: (e) => {
          const l = e.target as L.Path;
          l.setStyle({
            weight: 2,
            color: "#111111",
            fillOpacity: 0.9,
          });
          l.bringToFront();
        },
        mouseout: (e) => {
          if (layerRef.current) {
            // Re-apply original style
            const l = e.target as L.Path;
            const isSelected = dbCode === selectedRegion;
            l.setStyle({
              weight: isSelected ? 3 : 1,
              color: isSelected ? "#111111" : "#ffffff",
              fillOpacity: value === null ? 0.15 : 0.75,
            });
          }
        },
        click: () => {
          if (dbCode) onSelectRegion(dbCode);
        },
      });
    };

    layerRef.current = L.geoJSON(geoData as any, {
      style: style as any,
      onEachFeature: onEachFeature as any,
    }).addTo(map);
  }, [geoData, dataByRegion, selectedRegion, colorScale, onSelectRegion]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-2xl overflow-hidden"
      style={{ background: "#e8eef0" }}
    />
  );
}
