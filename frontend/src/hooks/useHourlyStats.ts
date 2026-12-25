import { useState, useEffect, useCallback, useRef } from "react";
import { useRealtimeUpdates } from "@/hooks/useRealtimeUpdates";
import { IS_MOCK_MODE } from "@/services/mockMode";
import { mockHourlyStats } from "@/services/mock/backend";

const HOURLY_STATS_URL = `${import.meta.env.VITE_DASHBOARD_API_URL}/hourlystats`;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

/** Water level station entry from the API */
export interface WaterLevelStation {
  station_id: string | null;
  station_name: string;
  district: string;
  main_basin: string;
  water_level_m: number;
  wl_status: string;
  threshold_normal_m: number;
  threshold_alert_m: number;
  threshold_warning_m: number;
  threshold_danger_m: number;
}

/** Rainfall station entry from the API */
export interface RainfallStation {
  station_id: string | null;
  station_name: string;
  district: string;
  rf_1h_mm: number;
  rf_intensity: string;
  rf_past_1d_mm: number;
  rf_past_2d_mm: number;
  rf_past_3d_mm: number;
}

/** Shape of a single district entry from the hourly stats API */
export interface HourlyDistrictStats {
  water_level: WaterLevelStation[];
  rainfall: RainfallStation[];
  openmeteo: {
    actual_temperature_2m: number;
    actual_relative_humidity_2m: number;
    actual_rain: number;
    actual_wind_speed_10m: number;
    actual_wind_direction_10m: number;
    actual_weather_code: number;
    forecast_temperature_2m: number;
    forecast_relative_humidity_2m: number;
    forecast_rain: number;
    forecast_wind_speed_10m: number;
    forecast_wind_direction_10m: number;
    forecast_weather_code: number;
    flood_river_discharge: number | null;
  } | null;
}

export interface HourlyStatsResponse {
  hour_myt: string;
  district_count: number;
  data: Record<string, HourlyDistrictStats>;
}

interface UseHourlyStatsReturn {
  data: HourlyStatsResponse | null;
  loading: boolean;
  error: string | null;
  /** Whether the WebSocket is connected for real-time updates */
  realtimeConnected: boolean;
  refetch: () => void;
}

// --- Module-level cache (shared across component mounts) ---

let cachedData: HourlyStatsResponse | null = null;
let cachedAt: Date | null = null;

function isCacheValid(): boolean {
  if (!cachedData || !cachedAt) return false;
  return Date.now() - cachedAt.getTime() < CACHE_TTL_MS;
}

// --- Retry logic ---

const MAX_RETRIES = 3;
const RETRY_DELAYS = [2000, 4000, 8000];

async function fetchWithRetry(url: string, retries = MAX_RETRIES): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const response = await fetch(url);
    if (response.ok || response.status < 500 || attempt === retries) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[attempt] ?? 8000));
  }
  return fetch(url);
}

/**
 * Fetches hourly statistics data from the API on page entry.
 * - Uses a 30-minute module-level cache so navigating away and back won't re-fetch.
 * - Retries up to 3 times on 5xx errors with exponential backoff.
 * - `refetch()` forces a fresh API call, bypassing the cache.
 * - Automatically receives real-time updates via WebSocket when new stats are published.
 */
export function useHourlyStats(): UseHourlyStatsReturn {
  const [data, setData] = useState<HourlyStatsResponse | null>(cachedData);
  const [loading, setLoading] = useState(!isCacheValid());
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  const fetchData = useCallback(async (bypassCache = false) => {
    // Use cache if valid and not a forced refetch
    if (!bypassCache && isCacheValid()) {
      setData(cachedData);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (IS_MOCK_MODE) {
        const mock = await mockHourlyStats();
        cachedData = mock;
        cachedAt = new Date();
        if (isMounted.current) setData(mock);
        return;
      }
      if (!HOURLY_STATS_URL) {
        throw new Error("Hourly stats API URL not configured");
      }
      const response = await fetchWithRetry(HOURLY_STATS_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = await response.json();
      const parsed: HourlyStatsResponse =
        typeof json.body === "string" ? JSON.parse(json.body) : json;

      // Update module-level cache
      cachedData = parsed;

      if (isMounted.current) {
        setData(parsed);
      }
    } catch (e) {
      if (isMounted.current) {
        setError(e instanceof Error ? e.message : "Failed to fetch hourly stats");
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    fetchData();
    return () => { isMounted.current = false; };
  }, [fetchData]);

  // Real-time: when new hourly stats arrive via WebSocket, refetch fresh data
  const handleNewHourlyStats = useCallback(() => {
    // Invalidate cache and refetch
    cachedData = null;
    cachedAt = null;
    fetchData(true);
  }, [fetchData]);

  const { connected: realtimeConnected } = useRealtimeUpdates({
    onNewHourlyStats: handleNewHourlyStats,
  });

  // Force refetch bypasses cache
  const refetch = useCallback(() => {
    fetchData(true);
  }, [fetchData]);

  return { data, loading, error, realtimeConnected, refetch };
}
