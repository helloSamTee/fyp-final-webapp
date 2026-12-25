import { MapPin, Clock, FileText } from "lucide-react";
import type { CitizenReport } from "@/lib/types";
import { REPORT_SEVERITY_COLORS } from "@/lib/constants";
import { useI18n } from "@/hooks/useI18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// --- Props ---
export interface GroundTruthStreamProps {
  reports: CitizenReport[];
}

// --- Constants ---
const DESCRIPTION_MAX_LENGTH = 100;

// --- Helpers ---
function truncateDescription(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + "…";
}

// --- Report Item ---
function ReportItem({ report }: { report: CitizenReport }) {
  const { t } = useI18n();
  const severityColor = REPORT_SEVERITY_COLORS[report.severity];
  const formatted_time = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true, 
      }).format(new Date(report.timestamp));

  return (
    <div className="border-b border-border p-3 last:border-b-0">
      {/* Header row: district + severity badge */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground truncate">
            {report.district}
          </span>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${severityColor.bg} ${severityColor.text}`}
        >
          {t(`severity.${report.severity}`)}
        </span>
      </div>

      {/* Description excerpt */}
      <p className="text-sm text-muted-foreground leading-relaxed mb-1.5">
        {truncateDescription(report.description, DESCRIPTION_MAX_LENGTH)}
      </p>

      {/* Report image - always shown when available */}
      {report.imageFileKey && (
        <div className="mb-1.5">
          <img
            src={report.imageFileKey}
            alt={`Flood report from ${report.district}`}
            className="w-full max-h-48 object-cover rounded-md border border-border"
          />
        </div>
      )}

      {/* Footer: timestamp */}
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="size-3" />
        <time dateTime={report.timestamp}>{formatted_time}</time>
      </div>
    </div>
  );
}

// --- Main Component ---
export function GroundTruthStream({ reports }: GroundTruthStreamProps) {
  const { t } = useI18n();

  return (
    <Card size="sm">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4 text-muted-foreground" />
          {t("groundTruth.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <FileText className="size-8 mb-2 opacity-50" />
            <p className="text-sm">{t("groundTruth.noReports")}</p>
          </div>
        ) : (
          <div className="flex flex-col max-h-96 overflow-y-auto">
            {reports.map((report) => (
              <ReportItem key={report.id} report={report} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
