import { CircleMarker, Popup } from "react-leaflet";
import { BarChart3, Brain, FileText, MessageSquare, CloudRain } from "lucide-react";
import { SEVERITY_COLORS } from "@/lib/constants";
import { useFloodData } from "@/hooks/useFloodData";
import { Button } from "@/components/ui/button";
import type { District, FloodDecision } from "@/lib/types";

export interface DistrictMarkerProps {
  district: District;
  onViewStats?: (district: District) => void;
}

const CATEGORY_LABEL: Record<string, string> = {
  none: "Normal",
  alert: "Alert",
  confirmed: "Confirmed Flood",
};

const CATEGORY_DOT_COLOR: Record<string, string> = {
  none: "#22c55e",
  alert: "#f59e0b",
  confirmed: "#ef4444",
};

function DecisionPopupContent({ decision }: { decision: FloodDecision }) {
  const statusColor = CATEGORY_DOT_COLOR[decision.flood_category] ?? "#22c55e";
  const statusLabel = CATEGORY_LABEL[decision.flood_category] ?? "Unknown";

  return (
    <div className="mt-2 space-y-2 border-t pt-2">
      {/* Flood status */}
      <div className="flex items-center gap-1.5">
        <span
          className="inline-block h-3 w-3 rounded-full"
          style={{ backgroundColor: statusColor }}
        />
        <span className="text-sm font-semibold" style={{ color: statusColor }}>
          {statusLabel}
        </span>
      </div>

      {/* Public posts and user reports */}
      <div className="flex items-center gap-1.5 text-xs">
        <MessageSquare className="h-3 w-3 text-blue-500 flex-shrink-0" />
        <span className="text-muted-foreground">Public Posts:</span>
        <span className="font-medium">{decision.social_post_count}</span>
        <span className="text-muted-foreground mx-0.5">·</span>
        <span className="text-muted-foreground">User Reports:</span>
        <span className="font-medium">{decision.user_report_count}</span>
      </div>

      {/* ML Confidence */}
      <div className="flex items-center gap-1.5 text-xs">
        <Brain className="h-3 w-3 text-purple-500 flex-shrink-0" />
        <span className="text-muted-foreground">ML Confidence:</span>
        <span className="font-medium">{(decision.ml_confidence * 100).toFixed(1)}%</span>
      </div>

      {/* Google Flood Forecast */}
      <div className="flex items-center gap-1.5 text-xs">
        <CloudRain className="h-3 w-3 text-rose-500 flex-shrink-0" />
        <span className="text-muted-foreground">Google Forecast:</span>
        <span className={`font-medium ${decision.google_forecast_active ? "text-rose-600" : "text-slate-500"}`}>
          {decision.google_forecast_active ? "⚠ Active" : "Inactive"}
        </span>
      </div>

      {/* Bedrock analysis */}
      <div className="text-xs">
        <div className="flex items-center gap-1.5 mb-0.5">
          <FileText className="h-3 w-3 text-amber-600 flex-shrink-0" />
          <span className="text-muted-foreground font-medium">AI Analysis:</span>
        </div>
        <p className="text-xs text-slate-700 leading-relaxed pl-[18px] whitespace-pre-wrap">
          {decision.bedrock_analysis || "No analysis available for this hour."}
        </p>
      </div>
    </div>
  );
}

/**
 * DistrictMarker renders a color-coded circle marker for a single district
 * on the map. Color is based on the district's current flood decision status.
 *
 * Clicking the marker shows a popup with:
 * - Flood status
 * - Number of public posts and user reports
 * - ML confidence
 * - Bedrock analysis (if available)
 */
export function DistrictMarker({ district, onViewStats }: DistrictMarkerProps) {
  const { decisionsMap } = useFloodData();
  const color = SEVERITY_COLORS[district.severity].hex;
  const decision = decisionsMap.get(district.id);

  return (
    <CircleMarker
      center={[district.latitude, district.longitude]}
      radius={8}
      pathOptions={{
        color,
        fillColor: color,
        fillOpacity: 0.7,
        weight: 2,
      }}
    >
      <Popup>
        <div className="text-sm min-w-[220px] max-w-[300px]">
          <p className="font-semibold text-base">{district.name}</p>
          <p className="text-muted-foreground text-xs">{district.state}</p>

          {/* Decision details */}
          {decision ? (
            <DecisionPopupContent decision={decision} />
          ) : (
            <div className="mt-2 space-y-2 border-t pt-2">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{ backgroundColor: "#22c55e" }}
                />
                <span className="text-sm font-semibold" style={{ color: "#22c55e" }}>
                  Normal
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <MessageSquare className="h-3 w-3 text-blue-500 flex-shrink-0" />
                <span className="text-muted-foreground">Public Posts:</span>
                <span className="font-medium">0</span>
                <span className="text-muted-foreground mx-0.5">·</span>
                <span className="text-muted-foreground">User Reports:</span>
                <span className="font-medium">0</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <Brain className="h-3 w-3 text-purple-500 flex-shrink-0" />
                <span className="text-muted-foreground">ML Confidence:</span>
                <span className="font-medium">N/A</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <CloudRain className="h-3 w-3 text-rose-500 flex-shrink-0" />
                <span className="text-muted-foreground">Google Forecast:</span>
                <span className="font-medium text-slate-500">Inactive</span>
              </div>
              <div className="text-xs">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <FileText className="h-3 w-3 text-amber-600 flex-shrink-0" />
                  <span className="text-muted-foreground font-medium">AI Analysis:</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed pl-[18px]">
                  No analysis available — district not flagged this hour.
                </p>
              </div>
            </div>
          )}

          {onViewStats && (
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-3 gap-1.5"
              onClick={() => onViewStats(district)}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              View Hourly Stats
            </Button>
          )}
        </div>
      </Popup>
    </CircleMarker>
  );
}
