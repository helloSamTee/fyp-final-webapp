import { useMemo } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Cell,
  Scatter,
  PieChart,
  Pie,
} from "recharts";
import { format, parseISO } from "date-fns";
import { Loader2, AlertCircle, Activity, HelpCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useDecisionHistory } from "@/hooks/useFloodDecisions";
import type { FloodDecision, TimePeriod } from "@/lib/types";
import { useI18n } from "@/hooks/useI18n";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";

const TIME_PERIOD_HOURS: Record<TimePeriod, number> = {
  "24h": 24,
  "7d": 168,
  "30d": 720,
};

interface FloodDecisionTimelineProps {
  districtId: string | null;
  timePeriod: TimePeriod;
}

interface TimelineDataPoint {
  hour: string;
  label: string;
  flood_category: string;
  ml_confidence: number;
  model_threshold: number;
  social_post_count: number;
  user_report_count: number;
  /** Total public posts = social + user reports */
  total_posts: number;
  confirmations: number;
  /** Whether Google Flood Forecast is active (0 or 1) */
  google_forecast_active: number;
  /** Numeric position for scatter dot (fixed at 0 so it sits on X-axis area) */
  status_dot: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  none: "#22c55e",
  alert: "#f59e0b",
  confirmed: "#ef4444",
};

function transformDecisions(decisions: FloodDecision[]): TimelineDataPoint[] {
  const sorted = [...decisions].sort((a, b) =>
    a.hour_bucket.localeCompare(b.hour_bucket)
  );

  return sorted.map((d) => {
    let label: string;
    try {
      label = format(parseISO(d.hour_bucket + ":00:00"), "MMM d, HH:mm");
    } catch {
      label = d.hour_bucket;
    }

    return {
      hour: d.hour_bucket,
      label,
      flood_category: d.flood_category,
      ml_confidence: d.ml_confidence * 100,
      model_threshold: d.model_threshold * 100,
      social_post_count: d.social_post_count,
      user_report_count: d.user_report_count,
      total_posts: d.social_post_count + d.user_report_count,
      confirmations: d.subscribers_confirming_yes,
      google_forecast_active: d.google_forecast_active,
      status_dot: 0,
    };
  });
}

interface StatusDistribution {
  name: string;
  value: number;
  fill: string;
}

function computeDistribution(decisions: FloodDecision[]): StatusDistribution[] {
  const counts: Record<string, number> = { none: 0, alert: 0, confirmed: 0 };
  for (const d of decisions) {
    counts[d.flood_category] = (counts[d.flood_category] ?? 0) + 1;
  }

  const items: StatusDistribution[] = [];
  if (counts.none > 0) items.push({ name: "Normal", value: counts.none, fill: CATEGORY_COLORS.none });
  if (counts.alert > 0) items.push({ name: "Alert", value: counts.alert, fill: CATEGORY_COLORS.alert });
  if (counts.confirmed > 0) items.push({ name: "Confirmed", value: counts.confirmed, fill: CATEGORY_COLORS.confirmed });

  return items;
}

function CategoryDot({ category }: { category: string }) {
  const color = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.none;
  return (
    <span
      className="inline-block h-2.5 w-2.5 rounded-full mr-1"
      style={{ backgroundColor: color }}
    />
  );
}

/** Popover explaining ML Confidence and Threshold to non-technical users */
function MLInfoTooltip({ t }: { t: (key: string) => string }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("mlInfo.title")}
        className="inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HelpCircle className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent side="top" sideOffset={8} className="w-80 p-4 text-left">
        <p className="font-semibold text-sm mb-3">{t("mlInfo.title")}</p>
        <ul className="space-y-2.5 text-xs text-muted-foreground list-none">
          <li className="flex gap-2">
            <span className="mt-0.5 shrink-0">🧠</span>
            <span>{t("mlInfo.confidence")}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 shrink-0">📊</span>
            <span>{t("mlInfo.threshold")}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 shrink-0">🌊</span>
            <span>{t("mlInfo.impact")}</span>
          </li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Custom shape for the scatter dots representing flood status.
 * Renders a colored circle at the bottom of the chart for each hour.
 */
function StatusDotShape(props: Record<string, unknown>) {
  const { cx, cy, payload } = props as { cx: number; cy: number; payload: TimelineDataPoint };
  const color = CATEGORY_COLORS[payload.flood_category] ?? CATEGORY_COLORS.none;
  return <circle cx={cx} cy={cy} r={6} fill={color} stroke="#fff" strokeWidth={1.5} />;
}

/**
 * Custom render label for pie chart
 */
function PieLabel(props: { name?: string; value?: number; percent?: number }) {
  const { name = "", value = 0, percent = 0 } = props;
  return `${name}: ${value} (${(percent * 100).toFixed(0)}%)`;
}

export function FloodDecisionTimeline({ districtId, timePeriod }: FloodDecisionTimelineProps) {
  const { t } = useI18n();
  const { data, loading, error } = useDecisionHistory(districtId);

  // Filter decisions client-side by the selected time period
  const filteredDecisions = useMemo(() => {
    if (!data?.decisions) return [];
    const cutoffMs = Date.now() - TIME_PERIOD_HOURS[timePeriod] * 60 * 60 * 1000;
    return data.decisions.filter((d) => {
      try {
        const ts = new Date(d.hour_bucket + ":00:00").getTime();
        return ts >= cutoffMs;
      } catch {
        return false;
      }
    });
  }, [data, timePeriod]);

  const chartData = useMemo(() => {
    return transformDecisions(filteredDecisions);
  }, [filteredDecisions]);

  const distribution = useMemo(() => {
    return computeDistribution(filteredDecisions);
  }, [filteredDecisions]);

  // Recompute summary client-side from filtered decisions
  const filteredSummary = useMemo(() => {
    if (filteredDecisions.length === 0) return null;
    let alertHours = 0;
    let confirmedHours = 0;
    let googleForecastHours = 0;
    let peakHour: string | null = null;
    let peakConfidence = 0;

    for (const d of filteredDecisions) {
      if (d.flood_category === "alert") alertHours++;
      if (d.flood_category === "confirmed") confirmedHours++;
      if (d.google_forecast_active) googleForecastHours++;
      if (d.ml_confidence > peakConfidence) {
        peakConfidence = d.ml_confidence;
        peakHour = d.hour_bucket;
      }
    }

    return {
      total_alert_hours: alertHours,
      total_confirmed_hours: confirmedHours,
      total_google_forecast_hours: googleForecastHours,
      peak_hour: peakHour,
    };
  }, [filteredDecisions]);

  // Get a representative threshold (they should all be the same for a district)
  const threshold = chartData.length > 0 ? chartData[0].model_threshold : null;

  if (!districtId) {
    return (
      <Card>
        {/* <CardHeader className="pb-2"> */}
          {/* <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4" />
            Flood Decision Timeline
          </CardTitle> */}
        {/* </CardHeader> */}
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            Select a district to view flood decision history.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4" />
            Flood Decision Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading history...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4" />
            Flood Decision Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Pie chart: status distribution */}
      {distribution.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Status Distribution</CardTitle>
            <p className="text-xs text-muted-foreground">
              Breakdown of hourly flood decisions over the selected period
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={PieLabel}
                    labelLine={{ stroke: "#94a3b8", strokeWidth: 1 }}
                  >
                    {distribution.map((entry, index) => (
                      <Cell key={`pie-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [`${value} hours`, name as string]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 12 }}
                    content={() => (
                      <div className="flex flex-wrap items-center justify-center gap-4 text-xs pt-2">
                        {distribution.map((d) => (
                          <span key={d.name} className="flex items-center gap-1">
                            <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: d.fill }} />
                            {d.name}
                          </span>
                        ))}
                      </div>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main combined chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4" />
            Flood Decision Timeline
            <MLInfoTooltip t={t} />
          </CardTitle>
          {filteredSummary && (
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mt-1">
              <span>
                <CategoryDot category="alert" />
                Alert hours: <strong className="text-foreground">{filteredSummary.total_alert_hours}</strong>
              </span>
              <span>
                <CategoryDot category="confirmed" />
                Confirmed hours: <strong className="text-foreground">{filteredSummary.total_confirmed_hours}</strong>
              </span>
              {filteredSummary.total_google_forecast_hours > 0 && (
                <span>
                  <span className="inline-block h-2.5 w-2.5 rounded-full mr-1" style={{ backgroundColor: "#f43f5e" }} />
                  Google Forecast: <strong className="text-foreground">{filteredSummary.total_google_forecast_hours}h</strong>
                </span>
              )}
              {filteredSummary.peak_hour && (
                <span>
                  Peak: <strong className="text-foreground">{filteredSummary.peak_hour}</strong>
                </span>
              )}
              <span>
                Records: <strong className="text-foreground">{filteredDecisions.length}</strong>
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No decision records found for this period.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <div className="min-w-[600px]">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 10, right: 50, left: 0, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />

                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    interval="preserveStartEnd"
                    height={50}
                    angle={-30}
                    textAnchor="end"
                  />

                  {/* Left Y-axis: Post counts */}
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11 }}
                    allowDecimals={false}
                    label={{
                      value: "Posts / Reports",
                      angle: -90,
                      position: "insideLeft",
                      fontSize: 11,
                      fill: "#64748b",
                      offset: 10,
                    }}
                  />

                  {/* Right Y-axis: ML Confidence (0-100%) */}
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val: number) => `${val}%`}
                    label={{
                      value: "ML Confidence",
                      angle: 90,
                      position: "insideRight",
                      fontSize: 11,
                      fill: "#7c3aed",
                      offset: 10,
                    }}
                  />

                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0]?.payload as TimelineDataPoint | undefined;
                      if (!d) return null;
                      return (
                        <div className="rounded-lg border bg-white p-3 shadow-md text-xs space-y-1 min-w-[180px]">
                          <p className="font-semibold">{d.label}</p>
                          <p className="flex items-center gap-1">
                            <CategoryDot category={d.flood_category} />
                            Final Status: <span className="capitalize font-medium">{d.flood_category === "none" ? "Normal" : d.flood_category}</span>
                          </p>
                          <hr className="my-1" />
                          <p>ML Confidence: <strong>{d.ml_confidence.toFixed(1)}%</strong></p>
                          <p>Threshold: <strong>{d.model_threshold.toFixed(1)}%</strong></p>
                          <p className="flex items-center gap-1">
                            Google Forecast:
                            <strong className={d.google_forecast_active ? "text-rose-600" : "text-slate-500"}>
                              {d.google_forecast_active ? "⚠ Active" : "Inactive"}
                            </strong>
                          </p>
                          <hr className="my-1" />
                          <p>Social Posts: <strong>{d.social_post_count}</strong></p>
                          <p>User Reports: <strong>{d.user_report_count}</strong></p>
                          <p>Confirmations: <strong>{d.confirmations}</strong></p>
                        </div>
                      );
                    }}
                  />

                  <Legend
                    wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                    content={() => (
                      <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-1 text-[11px] pt-2">
                        {/* Bar chart (Public Posts) */}
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground font-medium">Posts:</span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-3 w-4 rounded-[2px]" style={{ backgroundColor: "#6366f1" }} />
                            Social Posts
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-3 w-4 rounded-[2px]" style={{ backgroundColor: "#0ea5e9" }} />
                            User Reports
                          </span>
                        </div>
                        {/* ML section */}
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground font-medium">ML:</span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-0.5 w-4" style={{ backgroundColor: "#7c3aed" }} />
                            Confidence
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed" style={{ borderColor: "#dc2626" }} />
                            Threshold
                          </span>
                        </div>
                        {/* Flood Status */}
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground font-medium">Status:</span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: "#22c55e" }} />
                            Normal
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: "#f59e0b" }} />
                            Alert
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: "#ef4444" }} />
                            Confirmed
                          </span>
                        </div>
                        {/* Google Forecast */}
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground font-medium">Google:</span>
                          <span className="flex items-center gap-1">
                            <span className="inline-block h-3 w-4 rounded-[2px]" style={{ backgroundColor: "#f43f5e", opacity: 0.3 }} />
                            Forecast Active
                          </span>
                        </div>
                      </div>
                    )}
                  />

                  {/* Google Forecast active indicator (background bar) */}
                  <Bar
                    yAxisId="right"
                    dataKey="google_forecast_active"
                    name="Google Forecast"
                    fill="#f43f5e"
                    fillOpacity={0.15}
                    stroke="none"
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  />

                  {/* Stacked bars: social posts + user reports */}
                  <Bar
                    yAxisId="left"
                    dataKey="social_post_count"
                    name="Social Posts"
                    stackId="posts"
                    fill="#6366f1"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="user_report_count"
                    name="User Reports"
                    stackId="posts"
                    fill="#0ea5e9"
                    radius={[3, 3, 0, 0]}
                  />

                  {/* ML Confidence line */}
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="ml_confidence"
                    name="ML Confidence"
                    stroke="#7c3aed"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />

                  {/* Threshold dashed reference line */}
                  {threshold !== null && (
                    <ReferenceLine
                      yAxisId="right"
                      y={threshold}
                      stroke="#dc2626"
                      strokeDasharray="6 3"
                      strokeWidth={1.5}
                      label={{
                        value: `Threshold ${threshold.toFixed(0)}%`,
                        position: "right",
                        fontSize: 10,
                        fill: "#dc2626",
                      }}
                    />
                  )}

                  {/* Colored dots showing final flood status per hour */}
                  <Scatter
                    yAxisId="left"
                    dataKey="status_dot"
                    name="Flood Status"
                    shape={<StatusDotShape />}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`dot-${index}`}
                        fill={CATEGORY_COLORS[entry.flood_category] ?? CATEGORY_COLORS.none}
                      />
                    ))}
                  </Scatter>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
