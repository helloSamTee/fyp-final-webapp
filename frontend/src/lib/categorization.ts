// src/lib/categorization.ts

import type {
  WaterLevelCategory,
  RainfallCategory,
  CategoryStats,
  PRABNWaterLevelReading,
  PRABNRainfallReading,
} from "./types";

/** Standard rainfall thresholds (mm) — for display labels only */
export const RAINFALL_THRESHOLDS = {
  light: { min: 1, max: 10 },
  moderate: { min: 11, max: 30 },
  heavy: { min: 31, max: 60 },
  veryHeavy: { min: 60 },
} as const;

/**
 * Sum pre-computed water level category counts across all readings.
 * Each reading already contains counts from PRABN stations.
 */
export function computeWaterLevelStats(
  readings: PRABNWaterLevelReading[]
): CategoryStats<WaterLevelCategory> {
  const stats: CategoryStats<WaterLevelCategory> = {
    below_normal: 0,
    normal: 0,
    alert: 0,
    warning: 0,
    danger: 0,
  };

  for (const reading of readings) {
    stats.below_normal += reading.prabn_wl_n_below_normal ?? 0;
    stats.normal += reading.prabn_wl_n_normal ?? 0;
    stats.alert += reading.prabn_wl_n_alert ?? 0;
    stats.warning += reading.prabn_wl_n_warning ?? 0;
    stats.danger += reading.prabn_wl_n_danger ?? 0;
  }

  return stats;
}

/**
 * Sum pre-computed rainfall category counts across all readings.
 * Each reading already contains counts from PRABN stations.
 */
export function computeRainfallStats(
  readings: PRABNRainfallReading[]
): CategoryStats<RainfallCategory> {
  const stats: CategoryStats<RainfallCategory> = {
    no_rain: 0,
    light: 0,
    moderate: 0,
    heavy: 0,
    very_heavy: 0,
  };

  for (const reading of readings) {
    stats.no_rain += reading.prabn_rain_n_no_rain ?? 0;
    stats.light += reading.prabn_rain_n_light ?? 0;
    stats.moderate += reading.prabn_rain_n_moderate ?? 0;
    stats.heavy += reading.prabn_rain_n_heavy ?? 0;
    stats.very_heavy += reading.prabn_rain_n_very_heavy ?? 0;
  }

  return stats;
}
