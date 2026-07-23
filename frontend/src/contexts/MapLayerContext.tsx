import { createContext, useState, useCallback, type ReactNode } from "react";
import type { MapLayerState } from "@/lib/types";

const STORAGE_KEY = "banjir-map-layers";

const DEFAULT_LAYERS: MapLayerState = {
  floodMarkers: true,
  mlPrediction: true,
  cameras: true,
  socialHotspots: true,
};

export interface MapLayerContextValue {
  layers: MapLayerState;
  onToggle: (layer: keyof MapLayerState) => void;
}

export const MapLayerContext = createContext<MapLayerContextValue | null>(null);

function getInitialLayers(): MapLayerState {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<MapLayerState>;
      // Merge with defaults to handle any missing keys
      return { ...DEFAULT_LAYERS, ...parsed };
    }
  } catch {
    // sessionStorage may be unavailable
  }
  return DEFAULT_LAYERS;
}

export function MapLayerProvider({ children }: { children: ReactNode }) {
  const [layers, setLayers] = useState<MapLayerState>(getInitialLayers);

  const onToggle = useCallback((layer: keyof MapLayerState) => {
    setLayers((prev) => {
      const next = { ...prev, [layer]: !prev[layer] };
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // sessionStorage may be unavailable
      }
      return next;
    });
  }, []);

  return (
    <MapLayerContext value={{ layers, onToggle }}>
      {children}
    </MapLayerContext>
  );
}
