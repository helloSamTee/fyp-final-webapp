import { useEffect, useState } from "react";
import { Circle, Tooltip } from "react-leaflet";
import { dataService } from "@/services";
import { SEVERITY_COLORS } from "@/lib/constants";
import type { ForecastPoint, SeverityLevel } from "@/lib/types";

/**
 * Approximate center coordinates for Malaysian regions.
 * Used to position forecast prediction circles on the map.
 */
const REGION_CENTERS: Record<string, [number, number]> = {
  Kelantan: [5.3117, 102.1324],
  Terengganu: [5.3117, 103.1324],
  Pahang: [3.8126, 103.3256],
  Johor: [1.4854, 103.7618],
  Selangor: [3.0738, 101.5183],
  Perak: [4.5921, 101.0901],
  Kedah: [6.1184, 100.3685],
  "Pulau Pinang": [5.4164, 100.3327],
  "Negeri Sembilan": [2.7258, 101.9424],
  Melaka: [2.1896, 102.2501],
  Sabah: [5.9804, 116.0735],
  Sarawak: [2.4894, 111.8480],
  Perlis: [6.4438, 100.1986],
};

/**
 * Converts confidence value (0.5–0.95) to a circle radius in meters.
 * Higher confidence → larger radius for better visual prominence.
 */
function confidenceToRadius(confidence: number): number {
  const minRadius = 15000; // 15km
  const maxRadius = 40000; // 40km
  return minRadius + (confidence - 0.5) * ((maxRadius - minRadius) / 0.45);
}

/**
 * Returns fill opacity based on severity level.
 */
function severityOpacity(severity: SeverityLevel): number {
  switch (severity) {
    case "confirmed":
      return 0.4;
    case "alert":
      return 0.25;
    default:
      return 0.15;
  }
}

export function MLPredictionOverlay() {
  const [forecasts, setForecasts] = useState<ForecastPoint[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadForecasts() {
      try {
        const data = await dataService.getForecasts(48);
        if (!cancelled) {
          setForecasts(data);
        }
      } catch {
        // Silently handle fetch errors — overlay simply won't render
      }
    }

    loadForecasts();
    return () => { cancelled = true; };
  }, []);

  if (forecasts.length === 0) return null;

  return (
    <>
      {forecasts.map((forecast, index) => {
        const center = REGION_CENTERS[forecast.region];
        if (!center) return null;

        const color = SEVERITY_COLORS[forecast.predictedSeverity].hex;
        const radius = confidenceToRadius(forecast.confidence);
        const opacity = severityOpacity(forecast.predictedSeverity);

        return (
          <Circle
            key={`${forecast.region}-${forecast.timestamp}-${index}`}
            center={center}
            radius={radius}
            pathOptions={{
              color,
              fillColor: color,
              fillOpacity: opacity,
              weight: 1.5,
              opacity: 0.7,
            }}
          >
            <Tooltip>
              <div className="text-xs">
                <div className="font-semibold">{forecast.region}</div>
                <div>Severity: {forecast.predictedSeverity}</div>
                <div>Confidence: {Math.round(forecast.confidence * 100)}%</div>
                <div>Time: {new Date(forecast.timestamp).toLocaleString()}</div>
              </div>
            </Tooltip>
          </Circle>
        );
      })}
    </>
  );
}
