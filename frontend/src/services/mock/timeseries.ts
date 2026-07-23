import type {
  TimeSeriesPoint,
  RiverGauge,
  EnvironmentalParams,
  DistrictSensorData,
  TimePeriod,
  GovSensorReading,
  OpenMeteoReading,
  PRABNWaterLevelReading,
  PRABNRainfallReading,
} from "@/lib/types";
import {
  simulateDelay,
  randomFloat,
  randomInt,
  // randomItem,
  randomId,
} from "./helpers";
import { districts } from "./districts";

/**
 * Determines the number of data points and interval based on the period string.
 */
function getPeriodConfig(period: string): { points: number; intervalMs: number } {
  switch (period) {
    case "24h":
      return { points: 24, intervalMs: 60 * 60 * 1000 }; // hourly
    case "7d":
      return { points: 28, intervalMs: 6 * 60 * 60 * 1000 }; // every 6 hours over 7 days
    case "30d":
      return { points: 30, intervalMs: 24 * 60 * 60 * 1000 }; // daily
    default:
      return { points: 24, intervalMs: 60 * 60 * 1000 };
  }
}

/**
 * Returns a value range based on the time-series data type.
 */
function getValueRange(type: string): { min: number; max: number; decimals: number } {
  switch (type) {
    case "precipitation":
      return { min: 0, max: 80, decimals: 1 }; // mm/h
    case "river-level":
      return { min: 1.0, max: 8.0, decimals: 2 }; // meters
    case "temperature":
      return { min: 25, max: 35, decimals: 1 }; // °C
    case "discharge":
      return { min: 0, max: 5000, decimals: 0 }; // %
    case "wind-speed":
      return { min: 5, max: 30, decimals: 1 }; // km/h
    default:
      return { min: 0, max: 100, decimals: 1 };
  }
}

/**
 * Generates time-series data points for precipitation, river levels, etc.
 * The `type` parameter selects the data type, and `period` selects the time range.
 */
export async function getTimeSeries(
  type: string,
  period: string
): Promise<TimeSeriesPoint[]> {
  await simulateDelay();

  const { points, intervalMs } = getPeriodConfig(period);
  const { min, max, decimals } = getValueRange(type);
  const now = Date.now();
  const startTime = now - points * intervalMs;

  const data: TimeSeriesPoint[] = [];

  for (let i = 0; i < points; i++) {
    const timestamp = new Date(startTime + i * intervalMs).toISOString();
    const value = randomFloat(min, max, decimals);
    data.push({ timestamp, value });
  }

  return data;
}

/**
 * River gauge seed data for major Malaysian river systems.
 */
const RIVER_GAUGE_SEEDS = [
  {
    riverName: "Sungai Kelantan",
    stationName: "Kuala Krai",
    normalLevel: 3.0,
    alertLevel: 4.5,
    warningLevel: 5.5,
    dangerLevel: 7.0,
  },
  {
    riverName: "Sungai Pahang",
    stationName: "Temerloh",
    normalLevel: 2.5,
    alertLevel: 3.7,
    warningLevel: 4.5,
    dangerLevel: 6.0,
  },
  {
    riverName: "Sungai Perak",
    stationName: "Kuala Kangsar",
    normalLevel: 2.0,
    alertLevel: 3.2,
    warningLevel: 4.0,
    dangerLevel: 5.5,
  },
  {
    riverName: "Sungai Johor",
    stationName: "Kota Tinggi",
    normalLevel: 1.8,
    alertLevel: 2.8,
    warningLevel: 3.5,
    dangerLevel: 4.8,
  },
  {
    riverName: "Sungai Rajang",
    stationName: "Sibu",
    normalLevel: 3.5,
    alertLevel: 5.0,
    warningLevel: 6.0,
    dangerLevel: 8.0,
  },
  {
    riverName: "Sungai Terengganu",
    stationName: "Kuala Terengganu",
    normalLevel: 2.2,
    alertLevel: 3.4,
    warningLevel: 4.2,
    dangerLevel: 5.8,
  },
  {
    riverName: "Sungai Muda",
    stationName: "Jeniang",
    normalLevel: 1.5,
    alertLevel: 2.4,
    warningLevel: 3.0,
    dangerLevel: 4.2,
  },
  {
    riverName: "Sungai Kinabatangan",
    stationName: "Sandakan",
    normalLevel: 3.0,
    alertLevel: 4.2,
    warningLevel: 5.0,
    dangerLevel: 6.5,
  },
];

/**
 * Returns mock data for major Malaysian river systems with realistic gauge readings.
 */
export async function getRiverGauges(): Promise<RiverGauge[]> {
  await simulateDelay();

  return RIVER_GAUGE_SEEDS.map((seed) => {
    // Randomize current level around normal, occasionally reaching warning/danger
    const variance = randomFloat(-0.5, 2.5, 2);
    const currentLevel = Math.max(
      0.5,
      Number((seed.normalLevel + variance).toFixed(2))
    );

    return {
      id: randomId(),
      riverName: seed.riverName,
      stationName: seed.stationName,
      currentLevel,
      normalLevel: seed.normalLevel,
      alertLevel: seed.alertLevel,
      warningLevel: seed.warningLevel,
      dangerLevel: seed.dangerLevel,
      unit: "m",
    };
  });
}

// const WIND_DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/**
 * Returns current environmental parameters with tropical Malaysian ranges.
 */
export async function getEnvironmentalParams(): Promise<EnvironmentalParams> {
  await simulateDelay();

  return {
    temperature: randomFloat(25, 35, 1),
    discharge: randomInt(0, 5000),
    timestamp: new Date().toISOString(),
  };
}


// --- District Sensor Data (Three Sources) ---

/**
 * Returns the number of hourly data points for a given time period.
 */
function getHourlyPointCount(timePeriod: TimePeriod): number {
  switch (timePeriod) {
    case "24h":
      return 24;
    case "7d":
      return 168; // 7 * 24
    case "30d":
      return 720; // 30 * 24
    default:
      return 24;
  }
}



/**
 * Generates hourly government sensor data (water level and rainfall).
 * Water level: 0.5–5.0 meters with gradual variation.
 * Rainfall: 0–30 mm/hr with intermittent spikes.
 */
function generateHourlyGovData(timePeriod: TimePeriod): GovSensorReading[] {
  const count = getHourlyPointCount(timePeriod);
  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  const data: GovSensorReading[] = [];

  // Start with a base water level and gradually vary
  let waterLevel = randomFloat(1.0, 3.0, 2);

  for (let i = 0; i < count; i++) {
    const timestamp = new Date(now - (count - i) * hourMs).toISOString();

    // Water level walks randomly between 0.5 and 5.0
    const drift = randomFloat(-0.15, 0.15, 2);
    waterLevel = Math.max(0.5, Math.min(5.0, waterLevel + drift));
    waterLevel = Number(waterLevel.toFixed(2));

    // Rainfall: mostly low with occasional spikes
    const isRainy = Math.random() < 0.3;
    const rainfall = isRainy ? randomFloat(1, 30, 1) : randomFloat(0, 2, 1);

    data.push({ timestamp, waterLevel, rainfall });
  }

  return data;
}



/**
 * Generates hourly Open-Meteo simulated weather data.
 * Precipitation: 0–20 mm with intermittent rainfall.
 * Temperature: 24–35°C (tropical Malaysian climate with diurnal cycle).
 */
function generateHourlyMeteoData(timePeriod: TimePeriod): OpenMeteoReading[] {
  const count = getHourlyPointCount(timePeriod);
  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  const data: OpenMeteoReading[] = [];

  // WMO weather codes weighted toward tropical conditions
  const weatherCodes = [0, 1, 2, 3, 45, 51, 53, 55, 61, 63, 65, 80, 81, 82];

  for (let i = 0; i < count; i++) {
    const time = new Date(now - (count - i) * hourMs);
    const timestamp = time.toISOString();
    const hour = time.getUTCHours();

    // Precipitation: mostly dry with intermittent rainfall
    const isRainy = Math.random() < 0.25;
    const precipitation = isRainy ? randomFloat(0.5, 20, 1) : randomFloat(0, 1, 1);

    // Temperature: diurnal cycle (cooler at night, warmer midday)
    // Base 29°C, ±3°C from diurnal variation, ±1°C random noise
    const diurnalOffset = 3 * Math.sin(((hour - 6) / 24) * 2 * Math.PI);
    const noise = randomFloat(-1, 1, 1);
    const temperature = Math.max(24, Math.min(35, Number((29 + diurnalOffset + noise).toFixed(1))));

    const discharge = randomInt(0, 5000);

    // Wind speed: 5-30 km/h with occasional gusts
    const windSpeed = randomFloat(5, 30, 1);

    // Weather code: correlated with precipitation
    const weatherCode = isRainy
      ? weatherCodes[randomInt(6, weatherCodes.length - 1)]
      : weatherCodes[randomInt(0, 5)];

    data.push({ timestamp, precipitation, temperature, discharge, windSpeed, weatherCode });
  }

  return data;
}

/**
 * Generates hourly PRABN water level data with pre-computed category counts.
 */
function generateHourlyPRABNWaterLevel(timePeriod: TimePeriod): PRABNWaterLevelReading[] {
  const count = getHourlyPointCount(timePeriod);
  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  const data: PRABNWaterLevelReading[] = [];

  for (let i = 0; i < count; i++) {
    const timestamp = new Date(now - (count - i) * hourMs).toISOString();
    const stationCount = randomInt(3, 8);

    // Distribute stations across categories
    const nBelowNormal = randomInt(0, Math.floor(stationCount * 0.3));
    const nNormal = randomInt(0, Math.floor(stationCount * 0.4));
    const nAlert = randomInt(0, Math.max(0, stationCount - nBelowNormal - nNormal));
    const remaining = Math.max(0, stationCount - nBelowNormal - nNormal - nAlert);
    const nWarning = randomInt(0, remaining);
    const nDanger = remaining - nWarning;

    data.push({
      timestamp,
      prabn_wl_mean: randomFloat(1.0, 4.0, 2),
      prabn_wl_max: randomFloat(3.0, 6.0, 2),
      prabn_wl_min: randomFloat(0.5, 2.0, 2),
      prabn_wl_n_below_normal: nBelowNormal,
      prabn_wl_n_normal: nNormal,
      prabn_wl_n_alert: nAlert,
      prabn_wl_n_warning: nWarning,
      prabn_wl_n_danger: nDanger,
      prabn_wl_count: stationCount,
      prabn_n_stations_reporting_wl: stationCount,
    });
  }

  return data;
}

/**
 * Generates hourly PRABN rainfall data with pre-computed category counts.
 */
function generateHourlyPRABNRainfall(timePeriod: TimePeriod): PRABNRainfallReading[] {
  const count = getHourlyPointCount(timePeriod);
  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  const data: PRABNRainfallReading[] = [];

  for (let i = 0; i < count; i++) {
    const timestamp = new Date(now - (count - i) * hourMs).toISOString();
    const stationCount = randomInt(3, 8);

    // Distribute stations across rainfall categories
    const nNoRain = randomInt(0, Math.floor(stationCount * 0.4));
    const nLight = randomInt(0, Math.floor(stationCount * 0.3));
    const nModerate = randomInt(0, Math.max(0, stationCount - nNoRain - nLight));
    const remaining = Math.max(0, stationCount - nNoRain - nLight - nModerate);
    const nHeavy = randomInt(0, remaining);
    const nVeryHeavy = remaining - nHeavy;

    data.push({
      timestamp,
      prabn_rain_mean: randomFloat(0, 20, 1),
      prabn_rain_max: randomFloat(10, 60, 1),
      prabn_rain_total: randomFloat(0, 100, 1),
      prabn_rain_daily_mean: randomFloat(0, 30, 1),
      prabn_rain_daily_max: randomFloat(10, 80, 1),
      prabn_rain_n_no_rain: nNoRain,
      prabn_rain_n_light: nLight,
      prabn_rain_n_moderate: nModerate,
      prabn_rain_n_heavy: nHeavy,
      prabn_rain_n_very_heavy: nVeryHeavy,
      prabn_rain_count: stationCount,
      prabn_n_stations_reporting_rf: stationCount,
    });
  }

  return data;
}

/**
 * Looks up a district name from the district ID.
 * Falls back to a formatted ID string if not found.
 */
function getDistrictName(districtId: string): string {
  const district = districts.find((d) => d.id === districtId);
  return district?.name ?? districtId.replace("district-", "District ");
}

/**
 * Returns aggregated sensor data from all three sources for a given district and time period.
 * Simulates async API delay.
 */
export async function getDistrictSensorData(
  districtId: string,
  timePeriod: TimePeriod
): Promise<DistrictSensorData> {
  await simulateDelay();

  const govData: GovSensorReading[] = generateHourlyGovData(timePeriod);
  const meteoData: OpenMeteoReading[] = generateHourlyMeteoData(timePeriod);
  const prabnWlData: PRABNWaterLevelReading[] = generateHourlyPRABNWaterLevel(timePeriod);
  const prabnRfData: PRABNRainfallReading[] = generateHourlyPRABNRainfall(timePeriod);

  return {
    districtId,
    districtName: getDistrictName(districtId),
    governmentSensor: govData,
    openMeteo: meteoData,
    prabnWaterLevel: prabnWlData,
    prabnRainfall: prabnRfData,
  };
}
