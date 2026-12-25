import type { FloodDecision, DecisionsCurrentResponse, DecisionsHistoryResponse } from "@/lib/types";

import { IS_MOCK_MODE } from "@/services/mockMode";
import { mockCurrentDecisions, mockDecisionHistory } from "./mock/backend";

const DECISIONS_API_URL = "https://r4lofd5rw0.execute-api.us-east-1.amazonaws.com/Stage/decisions";

/**
 * Raw response shape from the current-mode decisions API.
 * The API returns `summaries` (bedrock analysis) separately from `decisions`,
 * and `model_threshold` / `model_version` at the top level.
 */
interface RawCurrentResponse {
  mode: "current";
  hour_bucket: string;
  model_threshold?: number;
  model_version?: string;
  decisions: Array<Record<string, unknown>>;
  summaries?: Array<{ district_id: string; bedrock_analysis: string }>;
  total_records?: number;
}

/**
 * Fetch current-hour flood decisions for all districts (map display).
 * Merges top-level `model_threshold`, `model_version`, and per-district
 * `bedrock_analysis` from `summaries` into each decision object.
 */
export async function getCurrentDecisions(hourBucket?: string): Promise<DecisionsCurrentResponse> {
  if (IS_MOCK_MODE) return mockCurrentDecisions();
  const url = new URL(DECISIONS_API_URL);
  url.searchParams.set("mode", "current");
  if (hourBucket) {
    url.searchParams.set("hour_bucket", hourBucket);
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const raw: RawCurrentResponse = await response.json();

  // Build a lookup map from summaries: district_id → bedrock_analysis
  const summaryMap = new Map<string, string>();
  if (raw.summaries) {
    for (const s of raw.summaries) {
      if (s.district_id) {
        summaryMap.set(s.district_id, s.bedrock_analysis ?? "");
      }
    }
  }

  // Merge top-level fields and summaries into each decision
  const decisions: FloodDecision[] = raw.decisions.map((d) => ({
    district_id: String(d.district_id ?? ""),
    hour_bucket: String(d.hour_bucket ?? raw.hour_bucket ?? ""),
    flood_category: (d.flood_category as FloodDecision["flood_category"]) ?? "none",
    ml_prediction: Number(d.ml_prediction ?? 0),
    ml_confidence: Number(d.ml_confidence ?? 0),
    model_threshold: Number(d.model_threshold ?? raw.model_threshold ?? 0),
    model_version: String(d.model_version ?? raw.model_version ?? "unknown"),
    social_post_count: Number(d.social_post_count ?? 0),
    user_report_count: Number(d.user_report_count ?? 0),
    subscribers_confirming_yes: Number(d.subscribers_confirming_yes ?? 0),
    subscribers_confirming_no: Number(d.subscribers_confirming_no ?? 0),
    google_forecast_active: Number(d.google_forecast_active ?? 0),
    bedrock_analysis: String(
      d.bedrock_analysis ?? summaryMap.get(String(d.district_id ?? "")) ?? ""
    ),
    created_at: String(d.created_at ?? ""),
  }));

  return {
    mode: "current",
    hour_bucket: raw.hour_bucket,
    total_records: raw.total_records ?? decisions.length,
    decisions,
  };
}

/**
 * Fetch historical flood decisions for a specific district or all active districts.
 */
export async function getDecisionHistory(
  districtId?: string,
  days: number = 30
): Promise<DecisionsHistoryResponse> {
  if (IS_MOCK_MODE) return mockDecisionHistory(districtId, days);
  const url = new URL(DECISIONS_API_URL);
  url.searchParams.set("mode", "history");
  url.searchParams.set("days", String(days));
  if (districtId) {
    url.searchParams.set("district_id", districtId);
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Map flood_category from the API to our SeverityLevel type.
 */
export function mapFloodCategoryToSeverity(
  category: FloodDecision["flood_category"]
): "normal" | "alert" | "confirmed" {
  switch (category) {
    case "confirmed":
      return "confirmed";
    case "alert":
      return "alert";
    case "none":
    default:
      return "normal";
  }
}
