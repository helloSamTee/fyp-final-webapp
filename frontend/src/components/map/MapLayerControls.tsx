import { Droplets, MapPin, Check } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import type { MapLayerState } from "@/lib/types";

export interface MapLayerControlsProps {
  layers: MapLayerState;
  onToggle: (layer: keyof MapLayerState) => void;
}

interface LayerOption {
  key: keyof MapLayerState;
  labelKey: string;
  icon: React.ReactNode;
}

const LAYER_OPTIONS: LayerOption[] = [
  { key: "floodMarkers", labelKey: "map.floodMarkers", icon: <Droplets className="h-3.5 w-3.5" /> },
  { key: "cameras", labelKey: "map.cameras", icon: <MapPin className="h-3.5 w-3.5" /> },
];

export function MapLayerControls({ layers, onToggle }: MapLayerControlsProps) {
  const { t } = useI18n();

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full border bg-background/90 px-2 py-1.5 shadow-md backdrop-blur-sm">
      {LAYER_OPTIONS.map(({ key, labelKey, icon }) => {
        const active = layers[key];
        return (
          <button
            key={key}
            type="button"
            onClick={() => onToggle(key)}
            aria-pressed={active}
            aria-label={t(labelKey)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors
              ${active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:bg-muted"
              }`}
          >
            {active && <Check className="h-3 w-3" />}
            {icon}
            <span className="whitespace-nowrap">{t(labelKey)}</span>
          </button>
        );
      })}
    </div>
  );
}
