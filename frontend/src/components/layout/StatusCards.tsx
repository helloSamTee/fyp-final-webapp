import { AlertTriangle, AlertCircle, Shield, Clock, Info } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import type { StatusSummary } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface StatusCardsProps {
  summary: StatusSummary;
  hourBucket?: string | null;
}

const STATUS_ITEMS = [
  {
    key: "confirmed" as const,
    translationKey: "status.confirmed",
    icon: AlertTriangle,
    dotColor: "bg-red-500",
    textColor: "text-red-700",
  },
  {
    key: "alert" as const,
    translationKey: "status.alert",
    icon: AlertCircle,
    dotColor: "bg-amber-500",
    textColor: "text-amber-700",
  },
  {
    key: "normal" as const,
    translationKey: "status.normal",
    icon: Shield,
    dotColor: "bg-green-500",
    textColor: "text-green-700",
  },
] as const;

function formatHourBucket(bucket: string | null | undefined): string {
  if (!bucket) return "";
  try {
    // Format "2026-07-08T14" → "Jul 8, 2:00 PM"
    const date = new Date(bucket + ":00:00");
    return date.toLocaleString("en-MY", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return bucket;
  }
}

export function StatusCards({ summary, hourBucket }: StatusCardsProps) {
  const { t } = useI18n();

  return (
    <div className="flex items-center justify-center gap-4 px-8 py-2 w-full">
      {/* Compact inline status strip */}
      <div className="flex items-center justify-center gap-2 sm:gap-4 rounded-lg border border-border bg-slate-50 px-3 sm:px-4 py-2 text-sm shadow-sm mx-auto">
        {STATUS_ITEMS.map(({ key, translationKey, dotColor, textColor }) => (
          <div key={key} className="flex items-center gap-1 sm:gap-1.5">
            <span className={`inline-block h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full ${dotColor}`} />
            <span className={`font-semibold text-xs sm:text-sm ${textColor}`}>{summary[key]}</span>
            <span className="text-muted-foreground text-[10px] sm:text-xs">{t(translationKey)}</span>
          </div>
        ))}

        {/* Info button to explain statuses */}
        <Dialog>
          <DialogTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("statusInfo.title")}
              />
            }
          >
            <Info className="h-4 w-4 text-muted-foreground" />
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("statusInfo.title")}</DialogTitle>
              <DialogDescription>{t("statusInfo.description")}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-2">
              {/* Normal */}
              <div className="flex items-start gap-3">
                <span className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full bg-green-500" />
                <div>
                  <p className="font-semibold text-green-700">{t("status.normal")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("statusInfo.normalDesc")}
                  </p>
                </div>
              </div>
              {/* Alert */}
              <div className="flex items-start gap-3">
                <span className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full bg-amber-500" />
                <div>
                  <p className="font-semibold text-amber-700">{t("status.alert")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("statusInfo.alertDesc")}
                  </p>
                </div>
              </div>
              {/* Confirmed */}
              <div className="flex items-start gap-3">
                <span className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full bg-red-500" />
                <div>
                  <p className="font-semibold text-red-700">{t("status.confirmed")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("statusInfo.confirmedDesc")}
                  </p>
                </div>
              </div>
            </div>
            {/* <DialogFooter showCloseButton /> */}
          </DialogContent>
        </Dialog>
      </div>

      {/* Hour bucket indicator */}
      {hourBucket && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{formatHourBucket(hourBucket)}</span>
        </div>
      )}
    </div>
  );
}
