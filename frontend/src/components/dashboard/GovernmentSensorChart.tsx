import { useMemo } from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useI18n } from "@/hooks/useI18n";
import type { GovSensorReading, TimePeriod } from "@/lib/types";

// Water level thresholds (meters)
const WATER_LEVEL_THRESHOLDS = {
  normal: 2.0, // up to 2m is normal
  warning: 4.0, // 2m - 4m is warning
  // above 4m is danger
} as const;

// Colors for threshold coding
const THRESHOLD_COLORS = {
  normal: "#22c55e", // green-500
  warning: "#f59e0b", // amber-500
  danger: "#ef4444", // red-500
} as const;

const RAINFALL_COLOR = "#3b82f6"; // blue-500

interface GovernmentSensorChartProps {
  data: GovSensorReading[];
  timePeriod: TimePeriod;
}

/**
 * Formats ISO timestamp to a readable time label based on the time period.
 */
function formatTimeLabel(timestamp: string, timePeriod: TimePeriod): string {
  const date = new Date(timestamp);
  switch (timePeriod) {
    case "24h":
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    case "7d":
      return date.toLocaleDateString([], { weekday: "short", hour: "2-digit" });
    case "30d":
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    default:
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

/**
 * Determines the threshold level color for a water level value.
 */
function getWaterLevelColor(waterLevel: number): string {
  if (waterLevel <= WATER_LEVEL_THRESHOLDS.normal) {
    return THRESHOLD_COLORS.normal;
  }
  if (waterLevel <= WATER_LEVEL_THRESHOLDS.warning) {
    return THRESHOLD_COLORS.warning;
  }
  return THRESHOLD_COLORS.danger;
}

/**
 * Determines the severity label for a water level value.
 */
function getWaterLevelSeverity(waterLevel: number): string {
  if (waterLevel <= WATER_LEVEL_THRESHOLDS.normal) {
    return "Normal";
  }
  if (waterLevel <= WATER_LEVEL_THRESHOLDS.warning) {
    return "Warning";
  }
  return "Danger";
}

const chartConfig = {
  waterLevel: {
    label: "Water Level",
    color: THRESHOLD_COLORS.normal,
  },
  rainfall: {
    label: "Rainfall",
    color: RAINFALL_COLOR,
  },
} satisfies ChartConfig;

export function GovernmentSensorChart({ data, timePeriod }: GovernmentSensorChartProps) {
  const { t } = useI18n();

  const chartData = useMemo(() => {
    return data.map((reading) => ({
      ...reading,
      timeLabel: formatTimeLabel(reading.timestamp, timePeriod),
      waterLevelColor: getWaterLevelColor(reading.waterLevel),
      waterLevelSeverity: getWaterLevelSeverity(reading.waterLevel),
    }));
  }, [data, timePeriod]);

  // Determine the gradient stops based on threshold levels relative to max value
  const maxWaterLevel = useMemo(() => {
    if (data.length === 0) return WATER_LEVEL_THRESHOLDS.warning + 2;
    return Math.max(...data.map((d) => d.waterLevel), WATER_LEVEL_THRESHOLDS.warning + 1);
  }, [data]);

  // Calculate gradient stop percentages (inverted because SVG gradient goes top to bottom)
  const normalStop = Math.min((WATER_LEVEL_THRESHOLDS.normal / maxWaterLevel) * 100, 100);
  const warningStop = Math.min((WATER_LEVEL_THRESHOLDS.warning / maxWaterLevel) * 100, 100);

  if (data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{t("dashboard.govSensor")}</CardTitle>
          <CardDescription>{t("dashboard.govSensorDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          <p className="text-center text-muted-foreground py-8">
            {t("dashboard.noData")}
          </p>
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
          <span>Source: Government sensor readings · Updated hourly</span>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t("dashboard.govSensor")}</CardTitle>
        <CardDescription>{t("dashboard.govSensorDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            accessibilityLayer
          >
            <defs>
              <linearGradient id="waterLevelGradient" x1="0" y1="1" x2="0" y2="0">
                <stop
                  offset="0%"
                  stopColor={THRESHOLD_COLORS.normal}
                  stopOpacity={0.4}
                />
                <stop
                  offset={`${normalStop}%`}
                  stopColor={THRESHOLD_COLORS.normal}
                  stopOpacity={0.4}
                />
                <stop
                  offset={`${normalStop}%`}
                  stopColor={THRESHOLD_COLORS.warning}
                  stopOpacity={0.4}
                />
                <stop
                  offset={`${warningStop}%`}
                  stopColor={THRESHOLD_COLORS.warning}
                  stopOpacity={0.4}
                />
                <stop
                  offset={`${warningStop}%`}
                  stopColor={THRESHOLD_COLORS.danger}
                  stopOpacity={0.4}
                />
                <stop
                  offset="100%"
                  stopColor={THRESHOLD_COLORS.danger}
                  stopOpacity={0.4}
                />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />

            <XAxis
              dataKey="timeLabel"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />

            <YAxis
              yAxisId="waterLevel"
              orientation="left"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              label={{
                value: "m",
                position: "insideTopLeft",
                offset: -5,
                style: { fontSize: 11, fill: "var(--color-muted-foreground)" },
              }}
              domain={[0, "auto"]}
            />

            <YAxis
              yAxisId="rainfall"
              orientation="right"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              label={{
                value: "mm/hr",
                position: "insideTopRight",
                offset: -5,
                style: { fontSize: 11, fill: "var(--color-muted-foreground)" },
              }}
              domain={[0, "auto"]}
            />

            {/* Threshold reference lines */}
            <ReferenceLine
              yAxisId="waterLevel"
              y={WATER_LEVEL_THRESHOLDS.normal}
              stroke={THRESHOLD_COLORS.normal}
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              label={{
                value: "Normal",
                position: "insideRight",
                style: { fontSize: 10, fill: THRESHOLD_COLORS.normal },
              }}
            />
            <ReferenceLine
              yAxisId="waterLevel"
              y={WATER_LEVEL_THRESHOLDS.warning}
              stroke={THRESHOLD_COLORS.warning}
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              label={{
                value: "Warning",
                position: "insideRight",
                style: { fontSize: 10, fill: THRESHOLD_COLORS.warning },
              }}
            />

            {/* Water level area with threshold gradient */}
            <Area
              yAxisId="waterLevel"
              type="monotone"
              dataKey="waterLevel"
              stroke={THRESHOLD_COLORS.normal}
              fill="url(#waterLevelGradient)"
              strokeWidth={2}
              name="waterLevel"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
            />

            {/* Rainfall line */}
            <Line
              yAxisId="rainfall"
              type="monotone"
              dataKey="rainfall"
              stroke={RAINFALL_COLOR}
              strokeWidth={2}
              name="rainfall"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
            />

            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(label) => String(label)}
                  formatter={(value, name) => {
                    if (name === "waterLevel") {
                      const numValue = Number(value);
                      const severity = getWaterLevelSeverity(numValue);
                      const color = getWaterLevelColor(numValue);
                      return (
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 w-2.5 rounded-[2px]"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-muted-foreground">Water Level</span>
                          <span className="font-mono font-medium tabular-nums">
                            {numValue.toFixed(2)} m
                          </span>
                          <span
                            className="text-xs font-medium"
                            style={{ color }}
                          >
                            ({severity})
                          </span>
                        </div>
                      );
                    }
                    if (name === "rainfall") {
                      return (
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 w-2.5 rounded-[2px]"
                            style={{ backgroundColor: RAINFALL_COLOR }}
                          />
                          <span className="text-muted-foreground">Rainfall</span>
                          <span className="font-mono font-medium tabular-nums">
                            {Number(value).toFixed(1)} mm/hr
                          </span>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              }
            />

            <ChartLegend content={<ChartLegendContent />} />
          </ComposedChart>
        </ChartContainer>

        {/* Threshold legend */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: THRESHOLD_COLORS.normal }}
            />
            <span>Normal (≤ {WATER_LEVEL_THRESHOLDS.normal}m)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: THRESHOLD_COLORS.warning }}
            />
            <span>Warning ({WATER_LEVEL_THRESHOLDS.normal}–{WATER_LEVEL_THRESHOLDS.warning}m)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: THRESHOLD_COLORS.danger }}
            />
            <span>Danger (&gt; {WATER_LEVEL_THRESHOLDS.warning}m)</span>
          </div>
        </div>

        {/* Data source attribution */}
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
        <span>Source: Government sensor readings · Updated hourly</span>
      </CardFooter>
    </Card>
  );
}
