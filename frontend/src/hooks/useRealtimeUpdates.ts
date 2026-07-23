/**
 * useRealtimeUpdates — React hook for consuming real-time WebSocket updates.
 *
 * Connects to the WebSocket service on mount and provides:
 * - Connection status
 * - Callbacks for each message type that components can handle
 *
 * Usage:
 *   useRealtimeUpdates({
 *     onNewPost: (data) => { ... },
 *     onNewReport: (data) => { ... },
 *     onNewDecision: (data) => { ... },
 *     onNewHourlyStats: (data) => { ... },
 *   });
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { wsService, type RealtimeMessage } from "@/services/websocket";

interface UseRealtimeUpdatesOptions {
  /** Called when a new social media post arrives */
  onNewPost?: (data: unknown, districtId?: string) => void;
  /** Called when a new user report arrives */
  onNewReport?: (data: unknown, districtId?: string) => void;
  /** Called when a new flood decision arrives */
  onNewDecision?: (data: unknown, districtId?: string) => void;
  /** Called when new hourly stats are available */
  onNewHourlyStats?: (data: unknown, districtId?: string) => void;
  /** Whether to enable the connection (default: true) */
  enabled?: boolean;
}

interface UseRealtimeUpdatesReturn {
  /** Whether the WebSocket is currently connected */
  connected: boolean;
  /** Subscribe to a specific district's updates */
  subscribeToDistrict: (districtId: string | null) => void;
}

export function useRealtimeUpdates(
  options: UseRealtimeUpdatesOptions = {}
): UseRealtimeUpdatesReturn {
  const { onNewPost, onNewReport, onNewDecision, onNewHourlyStats, enabled = true } = options;
  const [connected, setConnected] = useState(wsService.connected);

  // Keep refs to avoid re-subscribing when callbacks change
  const onNewPostRef = useRef(onNewPost);
  const onNewReportRef = useRef(onNewReport);
  const onNewDecisionRef = useRef(onNewDecision);
  const onNewHourlyStatsRef = useRef(onNewHourlyStats);

  onNewPostRef.current = onNewPost;
  onNewReportRef.current = onNewReport;
  onNewDecisionRef.current = onNewDecision;
  onNewHourlyStatsRef.current = onNewHourlyStats;

  useEffect(() => {
    if (!enabled) return;

    // Connect if not already connected
    wsService.connect();

    // Listen for connection state changes
    const unsubConn = wsService.onConnectionChange(setConnected);

    // Subscribe to message types
    const unsubPost = wsService.on("new_social_post", (msg: RealtimeMessage) => {
      onNewPostRef.current?.(msg.data, msg.district_id);
    });

    const unsubReport = wsService.on("new_user_report", (msg: RealtimeMessage) => {
      onNewReportRef.current?.(msg.data, msg.district_id);
    });

    const unsubDecision = wsService.on("new_decision", (msg: RealtimeMessage) => {
      onNewDecisionRef.current?.(msg.data, msg.district_id);
    });

    const unsubStats = wsService.on("new_hourly_stats", (msg: RealtimeMessage) => {
      onNewHourlyStatsRef.current?.(msg.data, msg.district_id);
    });

    return () => {
      unsubConn();
      unsubPost();
      unsubReport();
      unsubDecision();
      unsubStats();
    };
  }, [enabled]);

  const subscribeToDistrict = useCallback((districtId: string | null) => {
    wsService.subscribe(districtId);
  }, []);

  return { connected, subscribeToDistrict };
}
