import { useMemo, useState, useRef } from "react";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { format, parseISO } from "date-fns";
import { CloudRain } from "lucide-react";

import type { OpenMeteoReading, TimePeriod } from "@/lib/types";
import { useI18n } from "@/hooks/useI18n";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface OpenMeteoChartProps {
  data: OpenMeteoReading[];
  timePeriod: TimePeriod;
}

const chartConfig = {
  discharge: {
    label: "Discharge (m³/s)",
    color: "#8b5cf6", // purple-500
  },
  temperature: {
    label: "Temperature (°C)",
    color: "#f97316", // orange-500
  },
} satisfies ChartConfig;

// WMO Weather interpretation codes grouped into categories
interface WeatherCategory {
  label: string;
  color: string;
}

const WEATHER_CODE_MAP: Record<number, WeatherCategory> = {
  // Clear / Sunny — golden yellow
  0: { label: "Clear sky", color: "#facc15" },
  1: { label: "Mainly clear", color: "#fde047" },
  // Cloudy — slate/cool grey
  2: { label: "Partly cloudy", color: "#94a3b8" },
  3: { label: "Overcast", color: "#64748b" },
  // Fog — soft rose/pink
  45: { label: "Fog", color: "#fda4af" },
  48: { label: "Rime fog", color: "#fb7185" },
  // Drizzle — lime/chartreuse
  51: { label: "Light drizzle", color: "#a3e635" },
  53: { label: "Moderate drizzle", color: "#84cc16" },
  55: { label: "Dense drizzle", color: "#65a30d" },
  56: { label: "Light freezing drizzle", color: "#bef264" },
  57: { label: "Dense freezing drizzle", color: "#4d7c0f" },
  // Rain — hot pink/magenta
  61: { label: "Slight rain", color: "#f472b6" },
  63: { label: "Moderate rain", color: "#ec4899" },
  65: { label: "Heavy rain", color: "#be185d" },
  66: { label: "Light freezing rain", color: "#f9a8d4" },
  67: { label: "Heavy freezing rain", color: "#9d174d" },
  // Snow — teal/mint
  71: { label: "Slight snow", color: "#5eead4" },
  73: { label: "Moderate snow", color: "#2dd4bf" },
  75: { label: "Heavy snow", color: "#0d9488" },
  77: { label: "Snow grains", color: "#99f6e4" },
  // Rain showers — vivid red/crimson
  80: { label: "Slight rain showers", color: "#f87171" },
  81: { label: "Moderate rain showers", color: "#ef4444" },
  82: { label: "Violent rain showers", color: "#b91c1c" },
  // Snow showers — sky blue
  85: { label: "Slight snow showers", color: "#7dd3fc" },
  86: { label: "Heavy snow showers", color: "#38bdf8" },
};

function getWeatherCategory(code: number): WeatherCategory {
  return WEATHER_CODE_MAP[code] ?? { label: `Code ${code}`, color: "#6b7280" };
}

function formatTimestamp(timestamp: string, timePeriod: TimePeriod): string {
  const date = parseISO(timestamp);
  switch (timePeriod) {
    case "24h":
      return format(date, "HH:mm");
    case "7d":
      return format(date, "dd/MM HH:mm");
    case "30d":
      return format(date, "dd/MM");
  }
}

interface WeatherDataPoint {
  timestamp: string;
  weatherCode: number;
  weatherLabel: string;
  weatherColor: string;
}

function WeatherCodeStrip({ chartData }: { chartData: WeatherDataPoint[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipX, setTooltipX] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || chartData.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const index = Math.min(
      Math.floor((x / rect.width) * chartData.length),
      chartData.length - 1
    );
    setHoveredIndex(index);
    setTooltipX(x);
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  const hoveredEntry = hoveredIndex !== null ? chartData[hoveredIndex] : null;

  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-2">
        Weather Condition (WMO Code)
      </p>
      <div className="relative" onMouseLeave={handleMouseLeave}>
        {/* Tooltip */}
        {hoveredEntry && (
          <div
            className="absolute bottom-full mb-2 z-20 whitespace-nowrap rounded-md bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg border pointer-events-none"
            style={{
              left: `${tooltipX}px`,
              transform: "translateX(-50%)",
            }}
          >
            <div className="font-semibold">
              {format(parseISO(hoveredEntry.timestamp), "dd MMM yyyy, HH:mm")}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hoveredEntry.weatherColor }}
              />
              <span>{hoveredEntry.weatherLabel}</span>
            </div>
          </div>
        )}
        {/* Color strip */}
        <div
          ref={containerRef}
          className="h-6 w-full rounded overflow-hidden flex cursor-crosshair"
          onMouseMove={handleMouseMove}
        >
          {chartData.map((entry, index) => (
            <div
              key={`wc-${index}`}
              className="flex-1 h-full transition-opacity"
              style={{
                backgroundColor: entry.weatherColor,
                opacity: hoveredIndex === null || hoveredIndex === index ? 1 : 0.5,
              }}
            />
          ))}
        </div>
        {/* Hover indicator line */}
        {hoveredIndex !== null && (
          <div
            className="absolute top-0 h-6 w-0.5 bg-foreground/70 pointer-events-none"
            style={{ left: `${tooltipX}px` }}
          />
        )}
      </div>
    </div>
  );
}

export function OpenMeteoChart({ data, timePeriod }: OpenMeteoChartProps) {
  const { t } = useI18n();

  const chartData = useMemo(
    () =>
      data.map((reading) => ({
        timestamp: reading.timestamp,
        formattedTime: formatTimestamp(reading.timestamp, timePeriod),
        temperature: reading.temperature,
        discharge: reading.discharge,
        weatherCode: reading.weatherCode,
        weatherLabel: getWeatherCategory(reading.weatherCode).label,
        weatherColor: getWeatherCategory(reading.weatherCode).color,
      })),
    [data, timePeriod]
  );

  if (data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CloudRain className="h-5 w-5 text-blue-500" />
            {t("dashboard.openMeteo")}
          </CardTitle>
          <CardDescription>{t("dashboard.openMeteoDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          <p className="text-center text-muted-foreground py-8">
            {t("dashboard.noData")}
          </p>
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
          <span>{t("dashboard.openMeteo")} — Updated hourly</span>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CloudRain className="h-5 w-5 text-blue-500" />
          {t("dashboard.openMeteo")}
        </CardTitle>
        <CardDescription>{t("dashboard.openMeteoDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        {/* Discharge & Temperature Chart */}
        <ChartContainer config={chartConfig} className="h-[200px] w-full">
          <ComposedChart data={chartData} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="formattedTime"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
            />
            <YAxis
              yAxisId="discharge"
              orientation="left"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
              domain={[0, "auto"]}
              label={{
                value: "Discharge (m³/s)",
                angle: -90,
                position: "insideLeft",
                style: { textAnchor: "middle", fontSize: 11 },
              }}
            />
            <YAxis
              yAxisId="temperature"
              orientation="right"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
              label={{
                value: "Temperature (°C)",
                angle: 90,
                position: "insideRight",
                style: { textAnchor: "middle", fontSize: 11 },
              }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_value, payload) => {
                    if (payload && payload.length > 0) {
                      const timestamp = payload[0]?.payload?.timestamp;
                      if (timestamp) {
                        return format(parseISO(timestamp), "dd MMM yyyy, HH:mm");
                      }
                    }
                    return String(_value);
                  }}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Line
              yAxisId="discharge"
              dataKey="discharge"
              stroke="var(--color-discharge)"
              strokeWidth={2}
              dot={false}
              type="monotone"
            />
            <Line
              yAxisId="temperature"
              dataKey="temperature"
              stroke="var(--color-temperature)"
              strokeWidth={2}
              dot={false}
              type="monotone"
            />
          </ComposedChart>
        </ChartContainer>

        {/* Weather Code Strip */}
        <WeatherCodeStrip chartData={chartData} />

        {/* Legend for weather categories */}
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#facc15" }} />
            <span>Clear</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#64748b" }} />
            <span>Cloudy</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#fb7185" }} />
            <span>Fog</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#84cc16" }} />
            <span>Drizzle</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#ec4899" }} />
            <span>Rain</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#ef4444" }} />
            <span>Rain showers</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "#2dd4bf" }} />
            <span>Snow</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
        <span>
          {t("dashboard.openMeteo")} — Updated hourly
        </span>
      </CardFooter>
    </Card>
  );
}
