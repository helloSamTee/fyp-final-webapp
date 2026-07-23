import { useEffect, useState } from "react";
import {
  Thermometer,
  Droplets,
  // Wind,
  Waves,
  Gauge,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useI18n } from "@/hooks/useI18n";
import { dataService } from "@/services";
import type { RiverGauge, EnvironmentalParams } from "@/lib/types";

type GaugeStatus = "normal" | "alert" | "warning" | "danger";

function getGaugeStatus(gauge: RiverGauge): GaugeStatus {
  if (gauge.currentLevel >= gauge.dangerLevel) return "danger";
  if (gauge.currentLevel >= gauge.warningLevel) return "warning";
  if (gauge.currentLevel >= gauge.alertLevel) return "alert";
  return "normal";
}

const STATUS_STYLES: Record<GaugeStatus, { bg: string; text: string; dot: string }> = {
  normal: { bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  alert: { bg: "bg-yellow-50", text: "text-yellow-700", dot: "bg-yellow-500" },
  warning: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  danger: { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
};

const STATUS_LABELS: Record<GaugeStatus, string> = {
  normal: "Normal",
  alert: "Alert",
  warning: "Warning",
  danger: "Danger",
};

export function HydrologicalHub() {
  const { t } = useI18n();
  const [gauges, setGauges] = useState<RiverGauge[]>([]);
  const [envParams, setEnvParams] = useState<EnvironmentalParams | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [gaugeData, envData] = await Promise.all([
          dataService.getRiverGauges(),
          dataService.getEnvironmentalParams(),
        ]);
        setGauges(gaugeData);
        setEnvParams(envData);
      } catch {
        // Errors handled gracefully - empty state shown
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">
            {t("common.loading")}
          </span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Environmental Parameters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-teal-600" />
            {t("hydro.environmentalParams")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {envParams ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricCard
                icon={<Thermometer className="h-5 w-5 text-orange-500" />}
                label={t("hydro.temperature")}
                value={`${envParams.temperature}°C`}
              />
              <MetricCard
                icon={<Droplets className="h-5 w-5 text-blue-500" />}
                label={t("hydro.discharge")}
                value={`${envParams.discharge}%`}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("common.noData")}</p>
          )}
        </CardContent>
      </Card>

      {/* River Basin Gauges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Waves className="h-5 w-5 text-blue-600" />
            {t("hydro.riverBasinGauges")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {gauges.length > 0 ? (
            <div className="space-y-2">
              {/* Table header */}
              <div className="hidden sm:grid sm:grid-cols-[1fr_1fr_auto_auto] gap-3 px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                <span>River</span>
                <span>Station</span>
                <span className="text-right">{t("hydro.currentLevel")}</span>
                <span className="text-right w-20">Status</span>
              </div>

              {/* Gauge rows */}
              {gauges.map((gauge) => {
                const status = getGaugeStatus(gauge);
                const styles = STATUS_STYLES[status];

                return (
                  <div
                    key={gauge.id}
                    className={`rounded-lg border p-3 ${styles.bg} transition-colors`}
                  >
                    <div className="sm:grid sm:grid-cols-[1fr_1fr_auto_auto] sm:gap-3 sm:items-center">
                      {/* River name */}
                      <div className="font-medium text-sm">{gauge.riverName}</div>

                      {/* Station name */}
                      <div className="text-sm text-muted-foreground">
                        {gauge.stationName}
                      </div>

                      {/* Current level */}
                      <div className="text-sm font-semibold text-right mt-1 sm:mt-0">
                        {gauge.currentLevel} {gauge.unit}
                      </div>

                      {/* Status badge */}
                      <div className="flex items-center justify-end gap-1.5 mt-1 sm:mt-0 w-20">
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full ${styles.dot}`}
                          aria-hidden="true"
                        />
                        <span className={`text-xs font-semibold ${styles.text}`}>
                          {STATUS_LABELS[status]}
                        </span>
                      </div>
                    </div>

                    {/* Level thresholds - visible on mobile as extra info */}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground sm:mt-1">
                      <span>
                        {t("hydro.normalLevel")}: {gauge.normalLevel} {gauge.unit}
                      </span>
                      <span>
                        {t("hydro.alertLevel")}: {gauge.alertLevel} {gauge.unit}
                      </span>
                      <span>
                        {t("hydro.warningLevel")}: {gauge.warningLevel} {gauge.unit}
                      </span>
                      <span>
                        {t("hydro.dangerLevel")}: {gauge.dangerLevel} {gauge.unit}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("common.noData")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** Small metric card for environmental parameters */
function MetricCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border bg-background p-3 text-center">
      {icon}
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-lg font-semibold">{value}</span>
    </div>
  );
}
