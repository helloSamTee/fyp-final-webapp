import type { DashboardVisualizationResponse, OpenMeteoReading } from "@/lib/types";

import { IS_MOCK_MODE } from "@/services/mockMode";
import { mockVisualization } from "./mock/backend";

const API_BASE_URL = import.meta.env.VITE_DASHBOARD_API_URL;

/**
 * Maps raw Open-Meteo fields from the Lambda response (DynamoDB column names)
 * to the frontend OpenMeteoReading interface.
 */
function mapOpenMeteoReading(raw: Record<string, unknown>): OpenMeteoReading {
  return {
    timestamp: String(raw.timestamp ?? ""),
    precipitation: Number(raw.actual_precipitation ?? raw.precipitation ?? 0),
    temperature: Number(raw.actual_temperature_2m ?? raw.temperature ?? 0),
    discharge: Number(
      raw.flood_river_discharge ?? raw.discharge ?? 0
    ),
    windSpeed: Number(raw.actual_wind_speed_10m ?? raw.windSpeed ?? 0),
    weatherCode: Number(raw.actual_weather_code ?? raw.weatherCode ?? 0),
  };
}

/**
 * Fetch dashboard visualization data for a given district.
 * Always returns 30 days of data — frontend filters client-side.
 */
export async function getVisualizationData(
  districtId: string
): Promise<DashboardVisualizationResponse> {
  if (IS_MOCK_MODE) return mockVisualization(districtId);
  const url = new URL(`${API_BASE_URL}/visualisation`);
  url.searchParams.set("district_id", districtId);

  const response = await fetch(url.toString());

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(errorBody.error || `HTTP ${response.status}`);
  }

  const data = await response.json();

  // Transform Open-Meteo fields from DynamoDB column names to frontend shape
  return {
    ...data,
    openMeteo: (data.openMeteo ?? []).map(mapOpenMeteoReading),
  };
}
