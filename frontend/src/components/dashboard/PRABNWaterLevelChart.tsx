import { useMemo } from "react";
import {
  AreaChart,
  Area,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { format, parseISO } from "date-fns";
import { Waves } from "lucide-react";

import type { PRABNWaterLevelReading, TimePeriod, WaterLevelCategory } from "@/lib/types";
import { computeWaterLevelStats } from "@/lib/categorization";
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

interface PRABNWaterLevelChartProps {
  data: PRABNWaterLevelReading[];
  timePeriod: TimePeriod;
}

const CATEGORY_COLORS: Record<WaterLevelCategory, string> = {
  below_normal: "#3b82f6",
  normal: "#22c55e",
  alert: "#eab308",
  warning: "#f59e0b",
  danger: "#ef4444",
};

const averageChartConfig = {
  prabn_wl_mean: {
    label: "Mean Water Level (m)",
    color: "#0ea5e9",
  },
} satisfies ChartConfig;

const distributionChartConfig = {
  below_normal: {
    label: "Below Normal",
    color: CATEGORY_COLORS.below_normal,
  },
  normal: {
    label: "Normal",
    color: CATEGORY_COLORS.normal,
  },
  alert: {
    label: "Alert",
    color: CATEGORY_COLORS.alert,
  },
  warning: {
    label: "Warning",
    color: CATEGORY_COLORS.warning,
  },
  danger: {
    label: "Danger",
    color: CATEGORY_COLORS.danger,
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

export function PRABNWaterLevelChart({ data, timePeriod }: PRABNWaterLevelChartProps) {
  const { t } = useI18n();

  const chartData = useMemo(
    () =>
      data.map((reading) => ({
        timestamp: reading.timestamp,
        formattedTime: formatTimestamp(reading.timestamp, timePeriod),
        prabn_wl_mean: reading.prabn_wl_mean,
        below_normal: reading.prabn_wl_n_below_normal,
        normal: reading.prabn_wl_n_normal,
        alert: reading.prabn_wl_n_alert,
        warning: reading.prabn_wl_n_warning,
        danger: reading.prabn_wl_n_danger,
      })),
    [data, timePeriod]
  );

  const categoryStats = useMemo(() => computeWaterLevelStats(data), [data]);

  if (data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Waves className="h-5 w-5 text-blue-500" />
            PRABN Water Level
          </CardTitle>
          <CardDescription>
            Water level readings with category distribution
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          <p className="text-center text-muted-foreground py-8">
            {t("dashboard.noData")}
          </p>
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground py-3 mt-auto">
          <span>PRABN Water Level — Hourly station aggregates</span>
        </CardFooter>
      </Card>
    );
  }

  const totalReadings = Object.values(categoryStats).reduce((sum, v) => sum + v, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Waves className="h-5 w-5 text-blue-500" />
          PRABN Water Level
        </CardTitle>
        <CardDescription>
          Water level readings with category distribution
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
              <AreaChart data={chartData} accessibilityLayer>
                <defs>
                  <linearGradient id="fillWaterLevel" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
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
                    value: "Water Level (m)",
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
                  dataKey="prabn_wl_mean"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fill="url(#fillWaterLevel)"
                  fillOpacity={1}
                />
              </AreaChart>
            </ChartContainer>
          </TabsContent>

          <TabsContent value="distribution">
            <ChartContainer config={distributionChartConfig} className="h-[300px] w-full">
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
                  dataKey="below_normal"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.below_normal}
                  fill={CATEGORY_COLORS.below_normal}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="normal"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.normal}
                  fill={CATEGORY_COLORS.normal}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="alert"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.alert}
                  fill={CATEGORY_COLORS.alert}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="warning"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.warning}
                  fill={CATEGORY_COLORS.warning}
                  fillOpacity={0.7}
                />
                <Area
                  type="monotone"
                  dataKey="danger"
                  stackId="categories"
                  stroke={CATEGORY_COLORS.danger}
                  fill={CATEGORY_COLORS.danger}
                  fillOpacity={0.7}
                />
              </ComposedChart>
            </ChartContainer>
          </TabsContent>
        </Tabs>

        {/* Category Stats Section */}
        <div className="grid grid-cols-5 gap-2 pt-2 border-t">
          {(Object.entries(categoryStats) as [WaterLevelCategory, number][]).map(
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
        <span>PRABN Water Level — Hourly station aggregates</span>
      </CardFooter>
    </Card>
  );
}
