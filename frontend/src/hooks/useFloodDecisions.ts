import { useState, useEffect, useCallback, useRef } from "react";
import type { FloodDecision, DecisionsCurrentResponse, DecisionsHistoryResponse } from "@/lib/types";
import { getCurrentDecisions, getDecisionHistory } from "@/services/decisionsApi";
import { useRealtimeUpdates } from "@/hooks/useRealtimeUpdates";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// --- Module-level cache for current decisions ---
let cachedCurrentData: DecisionsCurrentResponse | null = null;
let cachedCurrentAt: Date | null = null;

function isCurrentCacheValid(): boolean {
  if (!cachedCurrentData || !cachedCurrentAt) return false;
  return Date.now() - cachedCurrentAt.getTime() < CACHE_TTL_MS;
}

export interface UseCurrentDecisionsReturn {
  decisions: FloodDecision[];
  hourBucket: string | null;
  loading: boolean;
  error: string | null;
  /** Whether the WebSocket is connected for real-time updates */
  realtimeConnected: boolean;
  refetch: () => void;
}

/**
 * Hook to fetch current-hour decisions for all districts.
 * Used by the map and status cards.
 * Automatically receives real-time updates when new decisions are published.
 */
export function useCurrentDecisions(): UseCurrentDecisionsReturn {
  const [data, setData] = useState<DecisionsCurrentResponse | null>(cachedCurrentData);
  const [loading, setLoading] = useState(!isCurrentCacheValid());
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  const fetchData = useCallback(async (bypassCache = false) => {
    if (!bypassCache && isCurrentCacheValid()) {
      setData(cachedCurrentData);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getCurrentDecisions();
      cachedCurrentData = response;
      cachedCurrentAt = new Date();
      if (isMounted.current) {
        setData(response);
      }
    } catch (e) {
      if (isMounted.current) {
        setError(e instanceof Error ? e.message : "Failed to fetch decisions");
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

  // Auto-refresh every 5 minutes (fallback when WebSocket is disconnected)
  useEffect(() => {
    const interval = setInterval(() => fetchData(true), CACHE_TTL_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Real-time: when a new decision arrives, append it to the current decisions
  const handleNewDecision = useCallback(
    (incoming: unknown) => {
      const decision = incoming as FloodDecision;
      if (!decision || !decision.district_id) return;

      setData((prev) => {
        if (!prev) return prev;
        // Replace existing decision for same district, or add new one
        const existing = prev.decisions.filter(
          (d) => d.district_id !== decision.district_id
        );
        return {
          ...prev,
          decisions: [...existing, decision],
          hour_bucket: decision.hour_bucket || prev.hour_bucket,
        };
      });

      // Invalidate the module-level cache so next full fetch is fresh
      cachedCurrentData = null;
      cachedCurrentAt = null;
    },
    []
  );

  const { connected: realtimeConnected } = useRealtimeUpdates({
    onNewDecision: handleNewDecision,
  });

  return {
    decisions: data?.decisions ?? [],
    hourBucket: data?.hour_bucket ?? null,
    loading,
    error,
    realtimeConnected,
    refetch: () => fetchData(true),
  };
}

export interface UseDecisionHistoryReturn {
  data: DecisionsHistoryResponse | null;
  loading: boolean;
  error: string | null;
  /** Whether the WebSocket is connected for real-time updates */
  realtimeConnected: boolean;
  refetch: () => void;
}

// --- Module-level cache for decision history per district ---
const historyCache = new Map<string, { data: DecisionsHistoryResponse; fetchedAt: number }>();
const HISTORY_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getHistoryCacheKey(districtId: string | undefined): string {
  return districtId ?? "__all__";
}

function isHistoryCacheValid(key: string): boolean {
  const entry = historyCache.get(key);
  if (!entry) return false;
  return Date.now() - entry.fetchedAt < HISTORY_CACHE_TTL_MS;
}

/**
 * Hook to fetch decision history for a specific district.
 * Always fetches 30 days of data and caches per district.
 * Time-period filtering is done client-side by the consumer.
 * Automatically appends new decisions as they arrive via WebSocket.
 */
export function useDecisionHistory(
  districtId?: string | null
): UseDecisionHistoryReturn {
  const cacheKey = getHistoryCacheKey(districtId ?? undefined);
  const cachedEntry = historyCache.get(cacheKey);
  const [data, setData] = useState<DecisionsHistoryResponse | null>(
    cachedEntry && isHistoryCacheValid(cacheKey) ? cachedEntry.data : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  const fetchData = useCallback(async (bypassCache = false) => {
    if (!districtId) {
      setData(null);
      return;
    }

    const key = getHistoryCacheKey(districtId);

    if (!bypassCache && isHistoryCacheValid(key)) {
      setData(historyCache.get(key)!.data);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Always fetch 30 days — client filters by time period
      const response = await getDecisionHistory(districtId, 30);
      historyCache.set(key, { data: response, fetchedAt: Date.now() });
      if (isMounted.current) {
        setData(response);
      }
    } catch (e) {
      if (isMounted.current) {
        setError(e instanceof Error ? e.message : "Failed to fetch decision history");
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [districtId]);

  useEffect(() => {
    isMounted.current = true;
    fetchData();
    return () => { isMounted.current = false; };
  }, [fetchData]);

  // Real-time: when a new decision arrives for the selected district, append it
  const handleNewDecision = useCallback(
    (incoming: unknown, _incomingDistrictId?: string) => {
      const decision = incoming as FloodDecision;
      if (!decision || !decision.district_id) return;

      // Only accept decisions for the selected district
      if (districtId && decision.district_id !== districtId) return;

      setData((prev) => {
        if (!prev) return prev;
        // Avoid duplicates by hour_bucket + district_id
        const alreadyExists = prev.decisions.some(
          (d) =>
            d.district_id === decision.district_id &&
            d.hour_bucket === decision.hour_bucket
        );
        if (alreadyExists) return prev;

        const updated = {
          ...prev,
          total_records: prev.total_records + 1,
          decisions: [...prev.decisions, decision],
        };

        // Update cache too
        const key = getHistoryCacheKey(districtId ?? undefined);
        historyCache.set(key, { data: updated, fetchedAt: Date.now() });

        return updated;
      });
    },
    [districtId]
  );

  const { connected: realtimeConnected } = useRealtimeUpdates({
    onNewDecision: handleNewDecision,
  });

  return {
    data,
    loading,
    error,
    realtimeConnected,
    refetch: () => fetchData(true),
  };
}
