import type {
  District,
  TimeSeriesPoint,
  RiverGauge,
  EnvironmentalParams,
  SocialPost,
  CameraFeed,
  CitizenReport,
  ReportFormData,
  ForecastPoint,
  TelemetryTopic,
  TelemetryReport,
  DistrictSensorData,
  TimePeriod,
} from "@/lib/types";

// Import all individual service functions
import { getDistricts, getDistrictById } from "./districts";
import { getTimeSeries, getRiverGauges, getEnvironmentalParams, getDistrictSensorData } from "./timeseries";
import { getSocialPosts } from "./social";
import { getCameraFeeds } from "./cameras";
import { getCitizenReports, submitReport } from "./reports";
import { getForecasts, getTelemetryReport } from "./forecasts";

/**
 * Interface for the centralized mock data service.
 * All functions return Promises to simulate real API call patterns.
 */
export interface MockDataService {
  getDistricts(): Promise<District[]>;
  getDistrictById(id: string): Promise<District | undefined>;
  getTimeSeries(type: string, period: string): Promise<TimeSeriesPoint[]>;
  getRiverGauges(): Promise<RiverGauge[]>;
  getEnvironmentalParams(): Promise<EnvironmentalParams>;
  getDistrictSensorData(districtId: string, timePeriod: TimePeriod): Promise<DistrictSensorData>;
  getSocialPosts(limit?: number): Promise<SocialPost[]>;
  getCameraFeeds(): Promise<CameraFeed[]>;
  getCitizenReports(): Promise<CitizenReport[]>;
  getForecasts(hours: 24 | 48 | 72): Promise<ForecastPoint[]>;
  getTelemetryReport(topic: TelemetryTopic): Promise<TelemetryReport>;
  submitReport(data: ReportFormData): Promise<{ success: boolean }>;
}

/**
 * Centralized mock data service implementing the MockDataService interface.
 * All methods simulate async API calls with configurable delays.
 */
export const mockDataService: MockDataService = {
  getDistricts,
  getDistrictById,
  getTimeSeries,
  getRiverGauges,
  getEnvironmentalParams,
  getDistrictSensorData,
  getSocialPosts,
  getCameraFeeds,
  getCitizenReports,
  getForecasts,
  getTelemetryReport,
  submitReport,
};

// Re-export all individual functions for direct use
export {
  getDistricts,
  getDistrictById,
  getTimeSeries,
  getRiverGauges,
  getEnvironmentalParams,
  getDistrictSensorData,
  getSocialPosts,
  getCameraFeeds,
  getCitizenReports,
  getForecasts,
  getTelemetryReport,
  submitReport,
};
