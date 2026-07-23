import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { DashboardVisualizationResponse, TimePeriod } from "@/lib/types";
import { getVisualizationData } from "@/services/dashboardApi";

const TIME_PERIOD_HOURS: Record<TimePeriod, number> = {
  "24h": 24,
  "7d": 168,
  "30d": 720,
};

/**
 * Filter an array of timestamped records to only include items
 * within the specified time period from now.
 */
export function filterByTimePeriod<T extends { timestamp: string }>(
  data: T[],
  timePeriod: TimePeriod
): T[] {
  const cutoff = new Date(
    Date.now() - TIME_PERIOD_HOURS[timePeriod] * 60 * 60 * 1000
  ).toISOString();
  return data.filter((item) => item.timestamp >= cutoff);
}

interface UseDashboardDataReturn {
  data: DashboardVisualizationResponse | null;
  filteredData: DashboardVisualizationResponse | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Custom hook for fetching and filtering dashboard visualization data.
 *
 * - Fetches 30-day data from the Lambda API when `districtId` changes
 * - Does NOT re-fetch when `timePeriod` changes (client-side filtering via useMemo)
 * - Returns both raw 30-day data and filtered data for the selected time period
 */
export function useDashboardData(
  districtId: string | null,
  timePeriod: TimePeriod
): UseDashboardDataReturn {
  const [data, setData] = useState<DashboardVisualizationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const districtIdRef = useRef<string | null>(districtId);

  // Keep ref in sync
  districtIdRef.current = districtId;

  // Fetch only when district changes (always returns 30 days)
  const fetchData = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await getVisualizationData(id);
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch data");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (districtId) {
      fetchData(districtId);
    } else {
      // Clear data when district is deselected (e.g., state change)
      setData(null);
      setError(null);
    }
  }, [districtId, fetchData]);

  // Refetch the current district's data (for retry on error)
  const refetch = useCallback(() => {
    if (districtIdRef.current) {
      fetchData(districtIdRef.current);
    }
  }, [fetchData]);

  // Client-side filtering by time period (no new API call)
  const filteredData = useMemo(() => {
    if (!data) return null;
    return {
      ...data,
      openMeteo: filterByTimePeriod(data.openMeteo, timePeriod),
      prabnWaterLevel: filterByTimePeriod(data.prabnWaterLevel, timePeriod),
      prabnRainfall: filterByTimePeriod(data.prabnRainfall, timePeriod),
    };
  }, [data, timePeriod]);

  return { data, filteredData, loading, error, refetch };
}
