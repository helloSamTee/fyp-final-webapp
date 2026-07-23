import { useContext } from "react";
import { MapLayerContext, type MapLayerContextValue } from "@/contexts/MapLayerContext";

export function useMapLayers(): MapLayerContextValue {
  const context = useContext(MapLayerContext);
  if (!context) {
    throw new Error("useMapLayers must be used within a MapLayerProvider");
  }
  return context;
}
