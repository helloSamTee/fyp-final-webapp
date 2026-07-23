import { useMemo } from "react";
import {
  CloudSun,
  Droplets,
  Waves,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { District } from "@/lib/types";
import type {
  HourlyStatsResponse,
  HourlyDistrictStats,
  WaterLevelStation,
  RainfallStation,
} from "@/hooks/useHourlyStats";

interface DistrictHourlyStatsProps {
  district: District;
  statsData: HourlyStatsResponse | null;
  fetchedAt: Date | null;
  loading: boolean;
  error: string | null;
  onReset?: () => void;
}

// --- Weather Code Helpers ---

function getWeatherDescription(code: number): string {
  const map: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
  };
  return map[code] ?? `Code ${code}`;
}

function getWeatherIcon(code: number): string {
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code <= 48) return "🌫️";
  if (code <= 57) return "🌦️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌧️";
  if (code >= 95) return "⛈️";
  return "🌤️";
}

// --- Rainfall Intensity Styles ---

const RF_INTENSITY_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  "No Rain": { bg: "bg-gray-50", text: "text-gray-700", dot: "bg-gray-400" },
  "Light": { bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  "Moderate": { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  "Heavy": { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
  "Very Heavy": { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
};

function getRainfallStyle(intensity: string) {
  return RF_INTENSITY_STYLES[intensity] ?? RF_INTENSITY_STYLES["No Rain"];
}

// --- Water Level Status Styles ---

const WL_STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  "Normal": { bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  "Alert": { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  "Warning": { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
  "Danger": { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
  "Unknown": { bg: "bg-slate-50", text: "text-slate-600", dot: "bg-slate-400" },
};

function getWaterLevelStyle(status: string) {
  return WL_STATUS_STYLES[status] ?? WL_STATUS_STYLES["Unknown"];
}

// --- Main Component ---

export function DistrictHourlyStats({
  district,
  statsData,
  fetchedAt,
  loading,
  error,
  onReset,
}: DistrictHourlyStatsProps) {
  const districtKey = useMemo(() => {
    return `${district.state.toUpperCase()}#${district.name.toUpperCase()}`;
  }, [district]);

  const districtStats: HourlyDistrictStats | null = useMemo(() => {
    if (!statsData?.data) return null;
    return statsData.data[districtKey] ?? null;
  }, [statsData, districtKey]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Loading statistics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 py-6 px-4 text-sm text-destructive">
        <AlertCircle className="h-4 w-4" />
        <span>{error}</span> 
        {/* Failed to load hourly data */}
      </div>
    );
  }

  if (!districtStats) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        No hourly data available for {district.name}
      </p>
    );
  }

  const meteo = districtStats.openmeteo;
  const updatedLabel = fetchedAt
    ? fetchedAt.toLocaleTimeString("en-MY", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "";

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">
          {district.name}, {district.state}
        </h2>
        <div className="flex items-center gap-2">
          {updatedLabel && (
            <span className="text-xs text-muted-foreground">
              Updated {updatedLabel}
            </span>
          )}
          {onReset && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-7 rounded-full"
              onClick={onReset}
              aria-label="Close district stats"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* 1. Weather Condition */}
        <WeatherConditionCard meteo={meteo} />

        {/* 2. Rainfall Stations */}
        <RainfallStationsCard stations={districtStats.rainfall} />

        {/* 3. Water Level Stations */}
        <WaterLevelStationsCard stations={districtStats.water_level} />
      </div>
    </div>
  );
}

// --- Weather Condition Card ---

function WeatherConditionCard({
  meteo,
}: {
  meteo: HourlyDistrictStats["openmeteo"];
}) {
  if (!meteo) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <CloudSun className="h-5 w-5 text-amber-500" />
            Weather Condition
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <CloudSun className="h-5 w-5 text-amber-500" />
          Weather Condition
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Current */}
        <div className="rounded-lg border p-3 bg-blue-50">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            Current
          </p>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getWeatherIcon(meteo.actual_weather_code)}</span>
            <div>
              <p className="text-sm font-semibold">{getWeatherDescription(meteo.actual_weather_code)}</p>
              <p className="text-xs text-muted-foreground">
                {meteo.actual_temperature_2m.toFixed(1)}°C · {meteo.actual_relative_humidity_2m.toFixed(0)}% humidity · {meteo.actual_rain.toFixed(1)} mm rain
              </p>
            </div>
          </div>
        </div>

        {/* Forecast (next hour) */}
        <div className="rounded-lg border p-3 bg-purple-50">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
            Next Hour Forecast
          </p>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getWeatherIcon(meteo.forecast_weather_code)}</span>
            <div>
              <p className="text-sm font-semibold">{getWeatherDescription(meteo.forecast_weather_code)}</p>
              <p className="text-xs text-muted-foreground">
                {meteo.forecast_temperature_2m.toFixed(1)}°C · {meteo.forecast_relative_humidity_2m.toFixed(0)}% humidity · {meteo.forecast_rain.toFixed(1)} mm rain
              </p>
            </div>
          </div>
        </div>

        {/* Estimated River Discharge */}
        <div className="rounded-lg border p-3 bg-cyan-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Waves className="h-4 w-4 text-cyan-600" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Est. River Discharge
              </span>
            </div>
            <span className="text-sm font-semibold">
              {meteo.flood_river_discharge !== null
                ? `${meteo.flood_river_discharge.toFixed(1)} m³/s`
                : "N/A"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Rainfall Stations Card ---

function RainfallStationsCard({ stations }: { stations: RainfallStation[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Droplets className="h-5 w-5 text-blue-500" />
          Rainfall Stations
          {stations.length > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              ({stations.length})
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {stations.length > 0 ? (
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
            {stations.map((station, i) => {
              const style = getRainfallStyle(station.rf_intensity);

              return (
                <div
                  key={`${station.station_name}-${i}`}
                  className={`rounded-lg border p-2.5 ${style.bg} transition-colors`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate flex-1">
                      {station.station_name}
                    </span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-muted-foreground">
                        {station.rf_1h_mm.toFixed(1)} mm/h
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full ${style.dot}`}
                          aria-hidden="true"
                        />
                        <span className={`text-xs font-semibold ${style.text} whitespace-nowrap`}>
                          {station.rf_intensity}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No rainfall stations reporting</p>
        )}
      </CardContent>
    </Card>
  );
}

// --- Water Level Stations Card ---

function WaterLevelStationsCard({ stations }: { stations: WaterLevelStation[] }) {
  // Filter out stations with invalid readings (-9999)
  const validStations = stations.filter((s) => s.water_level_m > -9000);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Waves className="h-5 w-5 text-blue-600" />
          Water Level Stations
          {validStations.length > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              ({validStations.length})
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {validStations.length > 0 ? (
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
            {validStations.map((station, i) => {
              const style = getWaterLevelStyle(station.wl_status);

              return (
                <div
                  key={`${station.station_name}-${i}`}
                  className={`rounded-lg border p-2.5 ${style.bg} transition-colors`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">
                        {station.station_name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {station.main_basin}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-semibold">
                        {station.water_level_m.toFixed(2)} m
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full ${style.dot}`}
                          aria-hidden="true"
                        />
                        <span className={`text-xs font-semibold ${style.text} whitespace-nowrap`}>
                          {station.wl_status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Thresholds */}
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
                    <span>Normal: {station.threshold_normal_m}m</span>
                    <span>Alert: {station.threshold_alert_m}m</span>
                    <span>Warning: {station.threshold_warning_m}m</span>
                    <span>Danger: {station.threshold_danger_m}m</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No water level stations reporting</p>
        )}
      </CardContent>
    </Card>
  );
}
