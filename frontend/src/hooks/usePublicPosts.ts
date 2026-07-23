import { useState, useEffect, useCallback, useRef } from "react";
import {
  fetchPublicPosts,
  toSocialPosts,
  toUserReportCameraFeeds,
  clearPublicPostsCache,
  type PublicPostRaw,
} from "@/services/publicPostsApi";
import { useRealtimeUpdates } from "@/hooks/useRealtimeUpdates";
import type { SocialPost, CameraFeed } from "@/lib/types";

interface UsePublicPostsOptions {
  /** Filter by source: "social_media" | "user_report" | undefined (both) */
  publicSource?: string;
  /** How many hours back to look */
  hour: number;
  /** Optional district ID filter */
  districtId?: string | null;
  /** Auto-refresh interval in ms (0 = no refresh) */
  refreshInterval?: number;
  /** Whether to enable fetching (default: true). Set to false to skip API calls. */
  enabled?: boolean;
}

interface UsePublicPostsReturn {
  /** Raw posts from API */
  rawPosts: PublicPostRaw[];
  /** Transformed social media posts */
  socialPosts: SocialPost[];
  /** Transformed user reports as camera feeds (with coordinates + images) */
  userReportFeeds: CameraFeed[];
  /** All user report posts (including those without images) */
  userReports: PublicPostRaw[];
  loading: boolean;
  error: string | null;
  /** Whether the WebSocket is connected for real-time updates */
  realtimeConnected: boolean;
  refetch: () => void;
}

export function usePublicPosts(options: UsePublicPostsOptions): UsePublicPostsReturn {
  const { publicSource, hour, districtId, refreshInterval = 0, enabled = true } = options;

  const [rawPosts, setRawPosts] = useState<PublicPostRaw[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    if (!enabled) {
      setRawPosts([]);
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const response = await fetchPublicPosts({
        publicSource,
        hour,
        districtId,
      });
      if (response.success) {
        setRawPosts(response.data);
      } else {
        setError("Failed to fetch public posts");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch public posts");
    } finally {
      setLoading(false);
    }
  }, [publicSource, hour, districtId, enabled]);

  // Initial fetch and refetch on param change
  useEffect(() => {
    if (enabled) {
      setLoading(true);
      fetchData();
    } else {
      setRawPosts([]);
      setLoading(false);
    }
  }, [fetchData, enabled]);

  // Auto-refresh (fallback for when WebSocket is not connected)
  useEffect(() => {
    if (refreshInterval > 0) {
      intervalRef.current = setInterval(fetchData, refreshInterval);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }
  }, [fetchData, refreshInterval]);

  // --- Real-time WebSocket updates ---
  // Prepend new posts as they arrive, deduplicating by id
  const handleNewPost = useCallback(
    (data: unknown, incomingDistrictId?: string) => {
      if (!enabled) return;
      // If filtering by source, only accept social_media
      if (publicSource && publicSource !== "social_media") return;
      // If filtering by district, only accept matching district
      if (districtId && incomingDistrictId && incomingDistrictId !== districtId) return;

      const post = data as PublicPostRaw;
      if (!post || !post.id) return;

      setRawPosts((prev) => {
        // Deduplicate
        if (prev.some((p) => p.id === post.id)) return prev;
        return [{ ...post, source: "social_media" }, ...prev];
      });
    },
    [enabled, publicSource, districtId]
  );

  const handleNewReport = useCallback(
    (data: unknown, incomingDistrictId?: string) => {
      if (!enabled) return;
      // If filtering by source, only accept user_report
      if (publicSource && publicSource !== "user_report") return;
      // If filtering by district, only accept matching district
      if (districtId && incomingDistrictId && incomingDistrictId !== districtId) return;

      const post = data as PublicPostRaw;
      if (!post || !post.id) return;

      setRawPosts((prev) => {
        if (prev.some((p) => p.id === post.id)) return prev;
        return [{ ...post, source: "user_report" }, ...prev];
      });
    },
    [enabled, publicSource, districtId]
  );

  const { connected: realtimeConnected } = useRealtimeUpdates({
    onNewPost: handleNewPost,
    onNewReport: handleNewReport,
    enabled,
  });

  const socialPosts = toSocialPosts(rawPosts);
  const userReportFeeds = toUserReportCameraFeeds(rawPosts);
  const userReports = rawPosts.filter((p) => p.source === "user_report");

  // refetch clears the frontend cache so a fresh API call is always made
  const refetch = useCallback(() => {
    clearPublicPostsCache();
    fetchData();
  }, [fetchData]);

  return {
    rawPosts,
    socialPosts,
    userReportFeeds,
    userReports,
    loading,
    error,
    realtimeConnected,
    refetch,
  };
}
