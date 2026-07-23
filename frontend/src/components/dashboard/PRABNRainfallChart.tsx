import { useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { format, parseISO } from "date-fns";
import { CloudRain } from "lucide-react";

import type { PRABNRainfallReading, TimePeriod, RainfallCategory } from "@/lib/types";
import { computeRainfallStats } from "@/lib/categorization";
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
  type ChartConfig,
} from "@/components/ui/chart";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface PRABNRainfallChartProps {
  data: PRABNRainfallReading[];
  timePeriod: TimePeriod;
}

const CATEGORY_COLORS: Record<RainfallCategory, string> = {
  no_rain: "#9ca3af",
  light: "#06b6d4",
  moderate: "#3b82f6",
  heavy: "#6366f1",
  very_heavy: "#7c3aed",
};

const averageChartConfig = {
  prabn_rain_mean: {
    label: "Mean Rainfall (mm)",
    color: "#3b82f6",
  },
} satisfies ChartConfig;

const distributionChartConfig = {
  no_rain: {
    label: "No Rain",
    color: CATEGORY_COLORS.no_rain,
  },
  light: {
    label: "Light",
    color: CATEGORY_COLORS.light,
  },
  moderate: {
    label: "Moderate",
    color: CATEGORY_COLORS.moderate,
  },
  heavy: {
    label: "Heavy",
    color: CATEGORY_COLORS.heavy,
  },
  very_heavy: {
    label: "Very Heavy",
    color: CATEGORY_COLORS.very_heavy,
  },
} satisfies ChartConfig;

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

export function PRABNRainfallChart({ data, timePeriod }: PRABNRainfallChartProps) {
  const { t } = useI18n();

  const chartData = useMemo(
    () =>
      data.map((reading) => ({
        timestamp: reading.timestamp,
        formattedTime: formatTimestamp(reading.timestamp, timePeriod),
        prabn_rain_mean: reading.prabn_rain_mean,
        no_rain: reading.prabn_rain_n_no_rain,
        light: reading.prabn_rain_n_light,
        moderate: reading.prabn_rain_n_moderate,
        heavy: reading.prabn_rain_n_heavy,
        very_heavy: reading.prabn_rain_n_very_heavy,
      })),
    [data, timePeriod]
  );

  const categoryStats = useMemo(() => computeRainfallStats(data), [data]);

  if (data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CloudRain className="h-5 w-5 text-blue-500" />
            PRABN Rainfall
          </CardTitle>
          <CardDescription>
            Rainfall readings with category distribution
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          <p className="text-center text-muted-foreground py-8">
            {t("dashboard.noData")}
          </p>
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
          <span>PRABN Rainfall — Hourly station aggregates</span>
        </CardFooter>
      </Card>
    );
  }

  const totalReadings = Object.values(categoryStats).reduce((sum, v) => sum + v, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CloudRain className="h-5 w-5 text-blue-500" />
          PRABN Rainfall
        </CardTitle>
        <CardDescription>
          Rainfall readings with category distribution
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        <Tabs defaultValue="average">
          <TabsList>
            <TabsTrigger value="average">Average</TabsTrigger>
            <TabsTrigger value="distribution">Distribution</TabsTrigger>
          </TabsList>

          <TabsContent value="average">
            <ChartContainer config={averageChartConfig} className="h-[300px] w-full">
              <BarChart data={chartData} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="formattedTime"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                  label={{
                    value: "Rainfall (mm)",
                    angle: -90,
                    position: "insideLeft",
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
                <Bar
                  dataKey="prabn_rain_mean"
                  fill="#3b82f6"
                  radius={[2, 2, 0, 0]}
                />
                {/* Rainfall intensity threshold lines */}
                <ReferenceLine
                  y={10}
                  stroke={CATEGORY_COLORS.light}
                  strokeDasharray="4 4"
                  label={{ value: "Light (1–10 mm)", position: "right", fontSize: 10, fill: CATEGORY_COLORS.light }}
                />
                <ReferenceLine
                  y={30}
                  stroke={CATEGORY_COLORS.moderate}
                  strokeDasharray="4 4"
                  label={{ value: "Moderate (11–30 mm)", position: "right", fontSize: 10, fill: CATEGORY_COLORS.moderate }}
                />
                <ReferenceLine
                  y={60}
                  stroke={CATEGORY_COLORS.heavy}
                  strokeDasharray="4 4"
                  label={{ value: "Heavy (31–60 mm)", position: "right", fontSize: 10, fill: CATEGORY_COLORS.heavy }}
                />
                <ReferenceLine
                  y={100}
                  stroke={CATEGORY_COLORS.very_heavy}
                  strokeDasharray="4 4"
                  label={{ value: "Very Heavy (>60 mm)", position: "right", fontSize: 10, fill: CATEGORY_COLORS.very_heavy }}
                />
              </BarChart>
            </ChartContainer>
          </TabsContent>

          <TabsContent value="distribution">
            <ChartContainer config={distributionChartConfig} className="h-[300px] w-full">
              <AreaChart data={chartData} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="formattedTime"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={12}
                  label={{
                    value: "Station Count",
                    angle: -90,
                    position: "insideLeft",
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
                <Area
                  type="monotone"
                  dataKey="no_rain"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.no_rain}
                  fill={CATEGORY_COLORS.no_rain}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="light"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.light}
                  fill={CATEGORY_COLORS.light}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="moderate"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.moderate}
                  fill={CATEGORY_COLORS.moderate}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="heavy"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.heavy}
                  fill={CATEGORY_COLORS.heavy}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="very_heavy"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.very_heavy}
                  fill={CATEGORY_COLORS.very_heavy}
                  fillOpacity={0.7}
                />
              </AreaChart>
            </ChartContainer>
          </TabsContent>
        </Tabs>

        {/* Category Stats Section */}
        <div className="grid grid-cols-5 gap-2 pt-2 border-t">
          {(Object.entries(categoryStats) as [RainfallCategory, number][]).map(
            ([category, count]) => (
              <div key={category} className="flex flex-col items-center gap-1 text-center">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[category] }}
                />
                <span className="text-xs font-medium capitalize">
                  {category.replace("_", " ")}
                </span>
                <span className="text-sm font-bold">{count}</span>
                {totalReadings > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {((count / totalReadings) * 100).toFixed(1)}%
                  </span>
                )}
              </div>
            )
          )}
        </div>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
        <span>PRABN Rainfall — Hourly station aggregates</span>
      </CardFooter>
    </Card>
  );
}
