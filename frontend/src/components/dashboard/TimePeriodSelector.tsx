import { Clock } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import type { TimePeriod } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

interface TimePeriodSelectorProps {
  value: TimePeriod;
  onChange: (period: TimePeriod) => void;
}

const TIME_PERIODS: TimePeriod[] = ["24h", "7d", "30d"];

const PERIOD_LABEL_KEYS: Record<TimePeriod, string> = {
  "24h": "dashboard.period24h",
  "7d": "dashboard.period7d",
  "30d": "dashboard.period30d",
};

export function TimePeriodSelector({ value, onChange }: TimePeriodSelectorProps) {
  const { t } = useI18n();

  return (
    <div className="flex items-center gap-2">
      <Clock className="size-4 text-muted-foreground" />
      <span className="text-sm font-medium text-muted-foreground">
        {t("dashboard.timePeriod")}
      </span>
      <ButtonGroup>
        {TIME_PERIODS.map((period) => (
          <Button
            key={period}
            variant={value === period ? "default" : "outline"}
            size="sm"
            onClick={() => onChange(period)}
            aria-pressed={value === period}
          >
            {t(PERIOD_LABEL_KEYS[period])}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  );
}
