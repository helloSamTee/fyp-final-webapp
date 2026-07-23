import { createContext, useState, useEffect, useCallback, type ReactNode } from "react";
import type { District, FloodDecision, SeverityLevel, StatusSummary } from "@/lib/types";
import { computeStatusSummary, getMaxSeverity } from "@/lib/utils";
import { dataService } from "@/services";
import { getCurrentDecisions, mapFloodCategoryToSeverity } from "@/services/decisionsApi";
import { useRealtimeUpdates } from "@/hooks/useRealtimeUpdates";

export interface FloodDataContextValue {
  districts: District[];
  /** Current-hour decision indexed by district_id */
  decisionsMap: Map<string, FloodDecision>;
  threatLevel: SeverityLevel;
  statusSummary: StatusSummary;
  lastSynced: string;
  hourBucket: string | null;
  loading: boolean;
  error: string | null;
  /** Whether the WebSocket is connected for real-time updates */
  realtimeConnected: boolean;
}

const defaultSummary: StatusSummary = { confirmed: 0, alert: 0, normal: 0 };

export const FloodDataContext = createContext<FloodDataContextValue | null>(null);

export function FloodDataProvider({ children }: { children: ReactNode }) {
  const [districts, setDistricts] = useState<District[]>([]);
  const [decisionsMap, setDecisionsMap] = useState<Map<string, FloodDecision>>(new Map());
  const [hourBucket, setHourBucket] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch district coordinates (from mock/static source) and current decisions in parallel
      const [districtData, decisionsResponse] = await Promise.all([
        dataService.getDistricts(),
        getCurrentDecisions().catch(() => null),
      ]);

      // Build decision lookup map
      const dMap = new Map<string, FloodDecision>();
      if (decisionsResponse?.decisions) {
        for (const d of decisionsResponse.decisions) {
          dMap.set(d.district_id, d);
        }
      }

      // Merge decision severity into district objects
      const mergedDistricts = districtData.map((district) => {
        const decision = dMap.get(district.id);
        if (decision) {
          return {
            ...district,
            severity: mapFloodCategoryToSeverity(decision.flood_category),
            lastUpdated: decision.created_at || district.lastUpdated,
          };
        }
        return { ...district, severity: "normal" as SeverityLevel };
      });

      setDistricts(mergedDistricts);
      setDecisionsMap(dMap);
      setHourBucket(decisionsResponse?.hour_bucket ?? null);

      // Use the most recent created_at from decisions as "last synced"
      let latestCreatedAt = "";
      if (decisionsResponse?.decisions?.length) {
        for (const d of decisionsResponse.decisions) {
          if (d.created_at && d.created_at > latestCreatedAt) {
            latestCreatedAt = d.created_at;
          }
        }
      }
      setLastSynced(latestCreatedAt || new Date().toISOString());
    } catch {
      setError("Unable to load flood data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // --- Real-time: handle new flood decisions via WebSocket ---
  const handleNewDecision = useCallback(
    (data: unknown) => {
      const decision = data as FloodDecision;
      if (!decision || !decision.district_id) return;

      // Update the decisions map
      setDecisionsMap((prev) => {
        const next = new Map(prev);
        next.set(decision.district_id, decision);
        return next;
      });

      // Update the corresponding district's severity
      setDistricts((prev) =>
        prev.map((district) => {
          if (district.id === decision.district_id) {
            return {
              ...district,
              severity: mapFloodCategoryToSeverity(decision.flood_category),
              lastUpdated: decision.created_at || district.lastUpdated,
            };
          }
          return district;
        })
      );

      // Update hour bucket and last synced
      if (decision.hour_bucket) {
        setHourBucket(decision.hour_bucket);
      }
      if (decision.created_at) {
        setLastSynced(decision.created_at);
      }
    },
    []
  );

  const { connected: realtimeConnected } = useRealtimeUpdates({
    onNewDecision: handleNewDecision,
  });

  const threatLevel = getMaxSeverity(districts);
  const statusSummary = districts.length > 0 ? computeStatusSummary(districts) : defaultSummary;

  return (
    <FloodDataContext value={{
      districts,
      decisionsMap,
      threatLevel,
      statusSummary,
      lastSynced,
      hourBucket,
      loading,
      error,
      realtimeConnected,
    }}>
      {children}
    </FloodDataContext>
  );
}
