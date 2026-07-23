import type {
  ForecastPoint,
  TelemetryTopic,
  TelemetryReport,
  TimeSeriesPoint,
} from "@/lib/types";
import {
  simulateDelay,
  randomFloat,
  randomItem,
  randomWeightedSeverity,
} from "./helpers";

/**
 * Malaysian states/regions used for forecast predictions.
 */
const MALAYSIAN_REGIONS = [
  "Kelantan",
  "Terengganu",
  "Pahang",
  "Johor",
  "Selangor",
  "Perak",
  "Kedah",
  "Pulau Pinang",
  "Negeri Sembilan",
  "Melaka",
  "Sabah",
  "Sarawak",
  "Perlis",
];

/**
 * Generates AI forecast predictions at 6-hour intervals for the specified time range.
 * Each point includes a region, predicted severity, and confidence score.
 */
export async function getForecasts(
  hours: 24 | 48 | 72
): Promise<ForecastPoint[]> {
  await simulateDelay();

  const points: ForecastPoint[] = [];
  const now = Date.now();
  const intervalMs = 6 * 60 * 60 * 1000; // 6-hour intervals
  const totalPoints = hours / 6;

  for (let i = 0; i < totalPoints; i++) {
    const timestamp = new Date(now + i * intervalMs).toISOString();
    const region = randomItem(MALAYSIAN_REGIONS);
    const predictedSeverity = randomWeightedSeverity();
    const confidence = randomFloat(0.5, 0.95, 2);

    points.push({
      timestamp,
      region,
      predictedSeverity,
      confidence,
    });
  }

  return points;
}

/**
 * Topic-specific configuration for telemetry reports.
 */
const TOPIC_CONFIG: Record<
  TelemetryTopic,
  {
    title: string;
    summary: string;
    valueRange: { min: number; max: number };
    stats: () => Record<string, number>;
  }
> = {
  "rainfall-intensity": {
    title: "Rainfall Intensity Analysis",
    summary:
      "Hourly rainfall measurements across monitored stations. Intensity levels indicate potential flood risk when sustained above 50mm/h.",
    valueRange: { min: 0, max: 80 },
    stats: () => ({
      averageIntensity: randomFloat(15, 45, 1),
      peakIntensity: randomFloat(50, 80, 1),
      stationsAboveWarning: Math.floor(randomFloat(2, 8, 0)),
      totalStationsMonitored: 24,
    }),
  },
  "river-levels": {
    title: "River Level Monitoring",
    summary:
      "Current water levels across major river basins. Stations exceeding warning thresholds trigger downstream alerts.",
    valueRange: { min: 1.0, max: 8.0 },
    stats: () => ({
      averageLevel: randomFloat(2.5, 4.5, 2),
      highestLevel: randomFloat(5.0, 8.0, 2),
      stationsAtDanger: Math.floor(randomFloat(0, 4, 0)),
      stationsAtWarning: Math.floor(randomFloat(3, 8, 0)),
    }),
  },
  "evacuation-centers": {
    title: "Evacuation Center Status",
    summary:
      "Occupancy and capacity tracking for active evacuation centers. Data updated every hour from NADMA field reports.",
    valueRange: { min: 50, max: 500 },
    stats: () => ({
      totalCentersActive: Math.floor(randomFloat(8, 20, 0)),
      totalEvacuees: Math.floor(randomFloat(1200, 5000, 0)),
      centersAtCapacity: Math.floor(randomFloat(1, 5, 0)),
      newRegistrations24h: Math.floor(randomFloat(50, 300, 0)),
    }),
  },
  "affected-population": {
    title: "Affected Population Overview",
    summary:
      "Estimated population impact across flood-affected districts. Figures compiled from district-level reports and satellite imagery analysis.",
    valueRange: { min: 100, max: 5000 },
    stats: () => ({
      totalAffected: Math.floor(randomFloat(8000, 25000, 0)),
      districtsImpacted: Math.floor(randomFloat(5, 15, 0)),
      familiesDisplaced: Math.floor(randomFloat(2000, 8000, 0)),
      rescueOperationsActive: Math.floor(randomFloat(3, 12, 0)),
    }),
  },
};

/**
 * Generates a compiled telemetry report for the specified topic.
 * Each report includes 24 time-series data points, a title, summary, and relevant statistics.
 */
export async function getTelemetryReport(
  topic: TelemetryTopic
): Promise<TelemetryReport> {
  await simulateDelay();

  const config = TOPIC_CONFIG[topic];
  const now = Date.now();
  const intervalMs = 60 * 60 * 1000; // 1-hour intervals

  const data: TimeSeriesPoint[] = [];
  for (let i = 0; i < 24; i++) {
    const timestamp = new Date(now - (23 - i) * intervalMs).toISOString();
    const value = randomFloat(config.valueRange.min, config.valueRange.max, 2);
    data.push({ timestamp, value });
  }

  return {
    topic,
    title: config.title,
    summary: config.summary,
    data,
    stats: config.stats(),
  };
}
