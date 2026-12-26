// src/lib/types.ts

// --- Severity ---
export type SeverityLevel = "normal" | "alert" | "confirmed";

export interface SeverityConfig {
  level: SeverityLevel;
  label: string;
  color: string; // Tailwind color class
  hexColor: string; // Hex for map markers
  description: string;
  actions: string;
}

// --- District ---
export interface District {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  severity: SeverityLevel;
  lastUpdated: string; // ISO 8601
}

// --- Status Summary ---
export interface StatusSummary {
  confirmed: number;
  alert: number;
  normal: number;
}

// --- Social Media ---
export interface SocialPost {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  platform: "twitter" | "facebook" | "telegram";
  location?: string;
}

// --- Camera Feed ---
export interface CameraFeed {
  id: string;
  locationName: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  lastCaptured: string;
  /** Reporter name (user reports only) */
  reporterName?: string;
  /** Report description (user reports only) */
  description?: string;
  /** User-perceived flood severity (user reports only) */
  severity?: string;
}

// --- Report Severity (user-perceived flood severity for citizen reports) ---
export type ReportSeverity = "minor" | "moderate" | "severe";

// --- Citizen Report ---
export interface CitizenReport {
  id: string;
  fullName: string;
  contactNumber: string;
  district: string;
  severity: ReportSeverity;
  landmark: string;
  description: string;
  imageFileKey?: string;
  timestamp: string;
  verified: boolean;
}

// --- Report Form ---
export interface ReportFormData {
  fullName: string;
  contactNumber: string;
  state: string;
  district: string;
  severity: ReportSeverity | "";
  landmark: string;
  description: string;
  image: File | null;
  latitude?: number;
  longitude?: number;
}

// --- Alert Subscription ---
export interface AlertSubscription {
  subscriptionId: string;
  email: string;
  state: string;
  district: string;
  threshold: "all" | "alert" | "confirmed";
  pushEnabled: boolean;
  createdAt: string;
}

// --- Sensor Data (Government Hourly) ---
export interface GovSensorReading {
  timestamp: string;    // ISO 8601, hourly intervals
  waterLevel: number;   // meters
  rainfall: number;     // mm/hr
}

// --- Open-Meteo Simulated Weather (Hourly) ---
export interface OpenMeteoReading {
  timestamp: string;    // ISO 8601, hourly intervals
  precipitation: number; // mm
  temperature: number;   // °C
  discharge: number;      // m3/s
  windSpeed: number;     // km/h
  weatherCode: number;   // WMO Weather interpretation code (WW)
}

// --- PRABN Water Level (Hourly, pre-computed category counts) ---
export interface PRABNWaterLevelReading {
  timestamp: string;
  prabn_wl_mean: number;
  prabn_wl_max: number;
  prabn_wl_min: number;
  prabn_wl_n_below_normal: number;
  prabn_wl_n_normal: number;
  prabn_wl_n_alert: number;
  prabn_wl_n_warning: number;
  prabn_wl_n_danger: number;
  prabn_wl_count: number;
  prabn_n_stations_reporting_wl: number;
}

// --- PRABN Rainfall (Hourly, pre-computed category counts) ---
export interface PRABNRainfallReading {
  timestamp: string;
  prabn_rain_mean: number;
  prabn_rain_max: number;
  prabn_rain_total: number;
  prabn_rain_daily_mean: number;
  prabn_rain_daily_max: number;
  prabn_rain_n_no_rain: number;
  prabn_rain_n_light: number;
  prabn_rain_n_moderate: number;
  prabn_rain_n_heavy: number;
  prabn_rain_n_very_heavy: number;
  prabn_rain_count: number;
  prabn_n_stations_reporting_rf: number;
}

// --- Water Level Category ---
export type WaterLevelCategory = "below_normal" | "normal" | "alert" | "warning" | "danger";

// --- Rainfall Category ---
export type RainfallCategory = "no_rain" | "light" | "moderate" | "heavy" | "very_heavy";

// --- Category Statistics ---
export type CategoryStats<T extends string> = Record<T, number>;

// --- Dashboard Visualization Lambda Response ---
export interface DashboardVisualizationResponse {
  districtId: string;
  openMeteo: OpenMeteoReading[];
  prabnWaterLevel: PRABNWaterLevelReading[];
  prabnRainfall: PRABNRainfallReading[];
}

// --- District Sensor Data (aggregated response) ---
export interface DistrictSensorData {
  districtId: string;
  districtName: string;
  governmentSensor: GovSensorReading[];
  openMeteo: OpenMeteoReading[];
  prabnWaterLevel: PRABNWaterLevelReading[];
  prabnRainfall: PRABNRainfallReading[];
}

// --- Time Period ---
export type TimePeriod = "24h" | "7d" | "30d";

// --- Time Series ---
export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
}

export interface RiverGauge {
  id: string;
  riverName: string;
  stationName: string;
  currentLevel: number;
  normalLevel: number;
  alertLevel: number;
  warningLevel: number;
  dangerLevel: number;
  unit: string;
}

export interface EnvironmentalParams {
  temperature: number;
  discharge: number;
  timestamp: string;
}

// --- Flood Decisions (Hourly) ---
export interface FloodDecision {
  district_id: string;
  hour_bucket: string;
  flood_category: "none" | "alert" | "confirmed";
  ml_prediction: number;
  ml_confidence: number;
  model_threshold: number;
  model_version: string;
  social_post_count: number;
  user_report_count: number;
  subscribers_confirming_yes: number;
  subscribers_confirming_no: number;
  google_forecast_active: number;
  bedrock_analysis: string;
  created_at: string;
}

export interface DecisionsCurrentResponse {
  mode: "current";
  hour_bucket: string;
  total_records: number;
  decisions: FloodDecision[];
}

export interface DecisionsHistoryResponse {
  mode: "history";
  district_id?: string;
  days: number;
  start_hour_bucket: string;
  end_hour_bucket: string;
  total_records: number;
  summary: {
    total_alert_hours: number;
    total_confirmed_hours: number;
    districts_affected: string[];
    peak_hour: string | null;
  };
  decisions: FloodDecision[];
}

// --- Forecast ---
export interface ForecastPoint {
  timestamp: string;
  region: string;
  predictedSeverity: SeverityLevel;
  confidence: number;
}

// --- Telemetry Report ---
export type TelemetryTopic =
  | "rainfall-intensity"
  | "river-levels"
  | "evacuation-centers"
  | "affected-population";

export interface TelemetryReport {
  topic: TelemetryTopic;
  title: string;
  summary: string;
  data: TimeSeriesPoint[];
  stats: Record<string, number>;
}

// --- Map Layers ---
export interface MapLayerState {
  floodMarkers: boolean;
  mlPrediction: boolean;
  cameras: boolean;
  socialHotspots: boolean;
}

// --- I18n ---
export type Language = "en" | "ms";
export type TranslationKey = string;
export type Translations = Record<TranslationKey, string>;

// --- API Error ---
export interface ApiError {
  code: string;
  message: string;
  statusCode?: number;
}

// --- API Response wrapper ---
export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: ApiError };
