import { useState, useEffect, useCallback } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Loader2, Activity, Droplets, Waves, Users, Home } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useI18n } from "@/hooks/useI18n";
import { dataService } from "@/services";
import type { TelemetryTopic, TelemetryReport } from "@/lib/types";

/**
 * Available telemetry topics with their configuration.
 */
const TOPIC_OPTIONS: { value: TelemetryTopic; labelKey: string; icon: React.ReactNode }[] = [
  { value: "rainfall-intensity", labelKey: "telemetry.rainfallIntensity", icon: <Droplets className="size-4" /> },
  { value: "river-levels", labelKey: "telemetry.riverLevels", icon: <Waves className="size-4" /> },
  { value: "evacuation-centers", labelKey: "telemetry.evacuationCenters", icon: <Home className="size-4" /> },
  { value: "affected-population", labelKey: "telemetry.affectedPopulation", icon: <Users className="size-4" /> },
];

/**
 * Maps stat keys to human-readable labels.
 */
const STAT_LABELS: Record<string, string> = {
  averageIntensity: "Avg Intensity (mm/h)",
  peakIntensity: "Peak Intensity (mm/h)",
  stationsAboveWarning: "Stations Above Warning",
  totalStationsMonitored: "Total Stations",
  averageLevel: "Avg Level (m)",
  highestLevel: "Highest Level (m)",
  stationsAtDanger: "Stations at Danger",
  stationsAtWarning: "Stations at Warning",
  totalCentersActive: "Active Centers",
  totalEvacuees: "Total Evacuees",
  centersAtCapacity: "Centers at Capacity",
  newRegistrations24h: "New Registrations (24h)",
  totalAffected: "Total Affected",
  districtsImpacted: "Districts Impacted",
  familiesDisplaced: "Families Displaced",
  rescueOperationsActive: "Rescue Ops Active",
};

/**
 * Color configuration for chart themes per topic.
 */
const TOPIC_COLORS: Record<TelemetryTopic, string> = {
  "rainfall-intensity": "hsl(210, 80%, 55%)",
  "river-levels": "hsl(190, 70%, 45%)",
  "evacuation-centers": "hsl(35, 85%, 55%)",
  "affected-population": "hsl(0, 65%, 55%)",
};

/**
 * TelemetryCompiler component.
 *
 * A self-contained dashboard widget that allows users to select a telemetry topic
 * and view compiled data including time-series charts and summary statistics.
 * Data is sourced from the dataService API.
 */
export function TelemetryCompiler() {
  const { t } = useI18n();
  const [selectedTopic, setSelectedTopic] = useState<TelemetryTopic | null>(null);
  const [report, setReport] = useState<TelemetryReport | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = useCallback(async (topic: TelemetryTopic) => {
    setLoading(true);
    try {
      const data = await dataService.getTelemetryReport(topic);
      setReport(data);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedTopic) {
      fetchReport(selectedTopic);
    }
  }, [selectedTopic, fetchReport]);

  const handleTopicChange = (value: string | null) => {
    if (value) setSelectedTopic(value as TelemetryTopic);
  };

  /**
   * Format timestamp to short time string for chart axis.
   */
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  /**
   * Format stat value for display.
   */
  const formatStatValue = (value: number) => {
    if (value >= 1000) {
      return value.toLocaleString();
    }
    return Number.isInteger(value) ? value.toString() : value.toFixed(2);
  };

  const chartConfig = selectedTopic
    ? {
        value: {
          label: report?.title ?? "Value",
          color: TOPIC_COLORS[selectedTopic],
        },
      }
    : { value: { label: "Value", color: "hsl(210, 80%, 55%)" } };

  const chartData = report?.data.map((point) => ({
    ...point,
    time: formatTime(point.timestamp),
  })) ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="size-5 text-primary" />
          {t("telemetry.title")}
        </CardTitle>
        <CardDescription>{t("telemetry.selectTopic")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Topic Selection Dropdown */}
        <Select value={selectedTopic ?? undefined} onValueChange={handleTopicChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t("telemetry.selectTopic")} />
          </SelectTrigger>
          <SelectContent>
            {TOPIC_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <span className="flex items-center gap-2">
                  {option.icon}
                  {t(option.labelKey)}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">{t("common.loading")}</span>
          </div>
        )}

        {/* Report Display */}
        {!loading && report && (
          <div className="space-y-4">
            {/* Report Title & Summary */}
            <div className="space-y-1">
              <h3 className="text-base font-semibold">{report.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {report.summary}
              </p>
            </div>

            {/* Time Series Chart */}
            <div className="rounded-lg border bg-muted/30 p-3">
              <ChartContainer config={chartConfig} className="h-[220px] w-full">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`gradient-${report.topic}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={TOPIC_COLORS[report.topic]} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={TOPIC_COLORS[report.topic]} stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                  <XAxis
                    dataKey="time"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    width={50}
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent indicator="line" />}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={TOPIC_COLORS[report.topic]}
                    strokeWidth={2}
                    fill={`url(#gradient-${report.topic})`}
                  />
                </AreaChart>
              </ChartContainer>
            </div>

            {/* Summary Statistics */}
            <div>
              <h4 className="mb-2 text-sm font-medium text-muted-foreground">
                {t("telemetry.summary")}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(report.stats).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex flex-col gap-1 rounded-lg border bg-background p-3"
                  >
                    <span className="text-xs text-muted-foreground truncate">
                      {STAT_LABELS[key] ?? key}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-sm font-semibold tabular-nums">
                        {formatStatValue(value)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !report && selectedTopic === null && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Activity className="size-10 text-muted-foreground/40 mb-2" />
            <p className="text-sm text-muted-foreground">
              {t("telemetry.noData")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
