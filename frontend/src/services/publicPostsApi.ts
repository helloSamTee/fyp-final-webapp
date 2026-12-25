import type { SocialPost, CameraFeed } from "@/lib/types";

import { IS_MOCK_MODE } from "@/services/mockMode";
import { mockPublicPosts } from "./mock/backend";

const API_BASE_URL = import.meta.env.VITE_DASHBOARD_API_URL;

// --- Types for API response ---
export interface PublicPostRaw {
  id: string;
  source: "social_media" | "user_report";
  fullName?: string;
  description?: string;
  landmark?: string;
  district?: string;
  district_id?: string;
  state?: string;
  severity?: string;
  imageUrl?: string | null;
  imageFileKey?: string | null;
  contactNumber?: string;
  timestamp?: string;
  created_at?: string;
  location?: {
    type: string;
    coordinates: [number, number]; // [lng, lat]
  };
  // Top-level lat/lng (used by user reports submitted via reportApi)
  // May arrive as number or string depending on how the submission Lambda stores them
  latitude?: number | string;
  longitude?: number | string;
  moderation?: {
    reason: string;
    needsReview: number;
    isFloodRelated: number;
    confidence: number;
  };
  // Social media specific fields
  post_id?: string;
  platform?: string;
  author?: string;
  content?: string;
  text?: string;
  post_url?: string;
  is_authority?: string;
  extracted_location?: string;
  flood_score?: string;
  bedrock_reasoning?: string;
  image_urls?: string[];
  video_thumb?: string;
}

export interface PublicPostsResponse {
  success: boolean;
  count: number;
  filters: {
    public_source: string[];
    hour: number;
    district_id: string | null;
  };
  data: PublicPostRaw[];
}

// --- Cache implementation ---
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<PublicPostsResponse>>();
const CACHE_TTL_MS = 30 * 1000; // 30 seconds — short TTL so new reports appear quickly

function getCacheKey(params: {
  publicSource?: string;
  hour: number;
  districtId?: string | null;
}): string {
  return `${params.districtId ?? "all"}_${params.hour}_${params.publicSource ?? "all"}`;
}

function getCached(key: string): PublicPostsResponse | null {
  const entry = cache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data;
  }
  if (entry) {
    cache.delete(key);
  }
  return null;
}

function setCache(key: string, data: PublicPostsResponse): void {
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

// --- API fetch ---
export async function fetchPublicPosts(params: {
  publicSource?: string;
  hour: number;
  districtId?: string | null;
}): Promise<PublicPostsResponse> {
  const cacheKey = getCacheKey(params);
  const cached = getCached(cacheKey);
  if (cached) return cached;

  if (IS_MOCK_MODE) {
    const mock = await mockPublicPosts(params);
    setCache(cacheKey, mock);
    return mock;
  }

  // Build URL with query parameters
  let url = `${API_BASE_URL}/public-posts?hour=${params.hour}`;
  if (params.publicSource) {
    url += `&public_source=${encodeURIComponent(params.publicSource)}`;
  }
  if (params.districtId) {
    url += `&district_id=${encodeURIComponent(params.districtId)}`;
  }

  const response = await fetch(url);

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(errorBody.error || `HTTP ${response.status}`);
  }

  const json = await response.json();
  // API Gateway Lambda proxy: response.json() gives us the parsed body directly.
  // But if for some reason it's wrapped in {statusCode, body}, handle that too.
  const data: PublicPostsResponse =
    typeof json.body === "string" ? JSON.parse(json.body) : json;

  setCache(cacheKey, data);
  return data;
}

// --- Transformers ---

/**
 * Converts raw social_media posts from the API into the SocialPost type
 * used by SocialFeedPanel.
 */
export function toSocialPosts(raw: PublicPostRaw[]): SocialPost[] {
  return raw
    .filter((post) => post.source === "social_media")
    .map((post) => ({
      id: post.id,
      author: post.author || post.fullName || "Anonymous",
      content: post.content || post.description || "",
      timestamp: post.created_at || post.timestamp || new Date().toISOString(),
      platform: (post.platform as SocialPost["platform"]) || "twitter",
      location: post.landmark || post.district || undefined,
    }));
}

/**
 * Resolves latitude/longitude from a post, supporting both:
 * - GeoJSON `location.coordinates` ([lng, lat])
 * - Top-level `latitude` / `longitude` fields (handles both number and string types
 *   since DynamoDB may store coordinates as strings depending on the ingestion Lambda)
 * Returns null if neither is available.
 */
function resolveCoordinates(post: PublicPostRaw): { lat: number; lng: number } | null {
  if (post.location?.coordinates) {
    const [lng, lat] = post.location.coordinates;
    if (typeof lat === "number" && typeof lng === "number" && isFinite(lat) && isFinite(lng)) {
      return { lat, lng };
    }
  }
  // Coerce to number to handle both numeric and string values from DynamoDB
  const lat = Number(post.latitude);
  const lng = Number(post.longitude);
  if (isFinite(lat) && isFinite(lng) && lat !== 0 && lng !== 0) {
    return { lat, lng };
  }
  return null;
}

/**
 * Resolves the image URL from a post, supporting both `imageUrl` and `imageFileKey` fields.
 * Returns null if no image is available.
 */
function resolveImageUrl(post: PublicPostRaw): string | null {
  const raw = post.imageUrl || post.imageFileKey;
  if (!raw) return null;
  return /^(https?:|data:)/.test(raw)
    ? raw
    : `https://floodfyp-user-reports.s3.amazonaws.com/${raw}`;
}

/**
 * Converts raw user_report posts from the API into the CameraFeed type
 * used by CameraViews on the map.
 *
 * Reports MUST have valid coordinates to appear on the map.
 * Reports without an image will use a placeholder.
 */
export function toUserReportCameraFeeds(raw: PublicPostRaw[]): CameraFeed[] {
  const reportPosts = raw.filter((post) => post.source === "user_report");

  if (reportPosts.length > 0) {
    console.log(
      `[toUserReportCameraFeeds] Found ${reportPosts.length} report posts. Checking coords/image...`
    );
  }

  return reportPosts
    .filter((post) => {
      const coords = resolveCoordinates(post);
      if (!coords) {
        console.warn(
          `[toUserReportCameraFeeds] Report skipped (no coords):`,
          { id: post.id, district: post.district, latitude: post.latitude, longitude: post.longitude, location: post.location }
        );
        return false;
      }
      return true;
    })
    .map((post) => {
      const coords = resolveCoordinates(post)!;
      const imageUrl = resolveImageUrl(post);
      return {
        id: post.id || `${post.district}_${post.timestamp}`,
        timestamp: post.timestamp,
        locationName: post.landmark || post.district || "User Report",
        latitude: coords.lat,
        longitude: coords.lng,
        imageUrl: imageUrl || "",
        lastCaptured: post.timestamp || post.created_at || new Date().toISOString(),
        reporterName: post.fullName || "Anonymous",
        description: post.description || "",
        severity: post.severity || "",
      };
    });
}

/**
 * Invalidate all cached data (useful for manual refresh).
 */
export function clearPublicPostsCache(): void {
  cache.clear();
}
