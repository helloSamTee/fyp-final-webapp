/**
 * Mock replacements for the real backend microservices.
 * Used by the API modules when VITE_USE_MOCK=true so that no network
 * request is ever sent to a real service.
 */
import type {
  CitizenReport,
  DashboardVisualizationResponse,
  DecisionsCurrentResponse,
  DecisionsHistoryResponse,
  FloodDecision,
} from "@/lib/types";
import type { PublicPostRaw, PublicPostsResponse } from "@/services/publicPostsApi";
import type {
  HourlyDistrictStats,
  HourlyStatsResponse,
} from "@/hooks/useHourlyStats";
import { districts } from "./districts";
import { getDistrictSensorData } from "./timeseries";
import { getSocialPosts } from "./social";
import { getCitizenReports } from "./reports";
import { randomImageUrl, randomInt, randomFloat, simulateDelay } from "./helpers";

/** Format used by the real API: "YYYY-MM-DDTHH" (UTC). */
function toHourBucket(date: Date): string {
  return date.toISOString().slice(0, 13);
}

function categoryFor(index: number): FloodDecision["flood_category"] {
  const r = (index * 7919) % 100;
  if (r < 6) return "confirmed";
  if (r < 20) return "alert";
  return "none";
}

function buildDecision(
  districtId: string,
  hourBucket: string,
  category: FloodDecision["flood_category"]
): FloodDecision {
  const flooded = category !== "none";
  return {
    district_id: districtId,
    hour_bucket: hourBucket,
    flood_category: category,
    ml_prediction: flooded ? randomFloat(0.6, 0.95) : randomFloat(0.01, 0.3),
    ml_confidence: randomFloat(0.6, 0.95),
    model_threshold: 0.5,
    model_version: "mock-v1",
    social_post_count: flooded ? randomInt(1, 12) : 0,
    user_report_count: flooded ? randomInt(0, 6) : 0,
    subscribers_confirming_yes: category === "confirmed" ? randomInt(2, 10) : 0,
    subscribers_confirming_no: randomInt(0, 2),
    google_forecast_active: flooded ? 1 : 0,
    bedrock_analysis: flooded
      ? "Mock analysis: rising water levels and increased reports suggest flooding risk in this district."
      : "Mock analysis: conditions are normal.",
    created_at: new Date().toISOString(),
  };
}

export async function mockCurrentDecisions(): Promise<DecisionsCurrentResponse> {
  await simulateDelay();
  const hourBucket = toHourBucket(new Date());
  const decisions = districts.map((d, i) => buildDecision(d.id, hourBucket, categoryFor(i)));
  return {
    mode: "current",
    hour_bucket: hourBucket,
    total_records: decisions.length,
    decisions,
  };
}

export async function mockDecisionHistory(
  districtId?: string,
  days = 30
): Promise<DecisionsHistoryResponse> {
  await simulateDelay();
  const targets = districtId
    ? [districtId]
    : districts.slice(0, 10).map((d) => d.id);
  const now = Date.now();
  const decisions: FloodDecision[] = [];
  targets.forEach((id, ti) => {
    for (let h = days * 24 - 1; h >= 0; h--) {
      const bucket = toHourBucket(new Date(now - h * 3600_000));
      // Only store a record for hours with activity, like the real table
      const category = categoryFor(h * 13 + ti * 31);
      if (category !== "none" || h % 6 === 0) {
        decisions.push(buildDecision(id, bucket, category));
      }
    }
  });
  const flooded = decisions.filter((d) => d.flood_category !== "none");
  const peak = flooded.sort((a, b) => b.ml_prediction - a.ml_prediction)[0];
  return {
    mode: "history",
    district_id: districtId,
    days,
    start_hour_bucket: toHourBucket(new Date(now - days * 24 * 3600_000)),
    end_hour_bucket: toHourBucket(new Date(now)),
    total_records: decisions.length,
    summary: {
      total_alert_hours: decisions.filter((d) => d.flood_category === "alert").length,
      total_confirmed_hours: decisions.filter((d) => d.flood_category === "confirmed").length,
      districts_affected: Array.from(new Set(flooded.map((d) => d.district_id))),
      peak_hour: peak?.hour_bucket ?? null,
    },
    decisions: decisions.sort((a, b) => a.hour_bucket.localeCompare(b.hour_bucket)),
  };
}

export async function mockVisualization(
  districtId: string
): Promise<DashboardVisualizationResponse> {
  const data = await getDistrictSensorData(districtId, "30d");
  return {
    districtId,
    openMeteo: data.openMeteo,
    prabnWaterLevel: data.prabnWaterLevel,
    prabnRainfall: data.prabnRainfall,
  };
}

export async function mockHourlyStats(): Promise<HourlyStatsResponse> {
  await simulateDelay();
  const data: Record<string, HourlyDistrictStats> = {};
  for (const d of districts) {
    const level = randomFloat(1, 6);
    data[d.id] = {
      water_level: [
        {
          station_id: null,
          station_name: `Mock Station ${d.name}`,
          district: d.name,
          main_basin: "Mock Basin",
          water_level_m: level,
          wl_status: level > 5 ? "alert" : "normal",
          threshold_normal_m: 3,
          threshold_alert_m: 5,
          threshold_warning_m: 6,
          threshold_danger_m: 7,
        },
      ],
      rainfall: [
        {
          station_id: null,
          station_name: `Mock Rain Gauge ${d.name}`,
          district: d.name,
          rf_1h_mm: randomFloat(0, 15, 1),
          rf_intensity: "light",
          rf_past_1d_mm: randomFloat(0, 60, 1),
          rf_past_2d_mm: randomFloat(0, 90, 1),
          rf_past_3d_mm: randomFloat(0, 120, 1),
        },
      ],
      openmeteo: {
        actual_temperature_2m: randomFloat(24, 33, 1),
        actual_relative_humidity_2m: randomInt(60, 95),
        actual_rain: randomFloat(0, 8, 1),
        actual_wind_speed_10m: randomFloat(2, 20, 1),
        actual_wind_direction_10m: randomInt(0, 359),
        actual_weather_code: 61,
        forecast_temperature_2m: randomFloat(24, 33, 1),
        forecast_relative_humidity_2m: randomInt(60, 95),
        forecast_rain: randomFloat(0, 8, 1),
        forecast_wind_speed_10m: randomFloat(2, 20, 1),
        forecast_wind_direction_10m: randomInt(0, 359),
        forecast_weather_code: 61,
        flood_river_discharge: randomFloat(10, 200, 1),
      },
    };
  }
  return { hour_myt: new Date().toISOString(), district_count: districts.length, data };
}

export async function mockPublicPosts(params: {
  publicSource?: string;
  hour: number;
  districtId?: string | null;
}): Promise<PublicPostsResponse> {
  const [social, reports] = await Promise.all([getSocialPosts(15), getCitizenReports()]);
  const pool = params.districtId
    ? districts.filter((d) => d.id === params.districtId)
    : districts;
  const pickDistrict = (i: number) => pool[i % Math.max(pool.length, 1)] ?? districts[0];

  const socialRaw: PublicPostRaw[] = social.map((p, i) => ({
    id: `mock-social-${p.id}`,
    source: "social_media",
    author: p.author,
    content: p.content,
    platform: p.platform,
    created_at: p.timestamp,
    timestamp: p.timestamp,
    district: pickDistrict(i).name,
    district_id: pickDistrict(i).id,
  }));

  const reportRaw: PublicPostRaw[] = reports.map((r: CitizenReport, i) => {
    const d = pickDistrict(i);
    return {
      id: `mock-report-${r.id}`,
      source: "user_report",
      fullName: r.fullName,
      contactNumber: r.contactNumber,
      description: r.description,
      landmark: r.landmark,
      district: d.name,
      district_id: d.id,
      state: d.state,
      severity: r.severity,
      imageUrl: randomImageUrl(800, 600),
      latitude: d.latitude,
      longitude: d.longitude,
      timestamp: r.timestamp,
      created_at: r.timestamp,
      moderation: { reason: "mock", needsReview: 0, isFloodRelated: 1, confidence: 0.9 },
    };
  });

  const sources = params.publicSource ? params.publicSource.split(",") : [];
  const data = [...socialRaw, ...reportRaw].filter(
    (p) => sources.length === 0 || sources.includes(p.source)
  );
  return {
    success: true,
    count: data.length,
    filters: {
      public_source: sources,
      hour: params.hour,
      district_id: params.districtId ?? null,
    },
    data,
  };
}

export async function mockChatReply(message: string): Promise<{ reply: string }> {
  await simulateDelay(400, 1000);
  return {
    reply: `[Mock mode] The chatbot service is not connected. You said: "${message}"`,
  };
}
