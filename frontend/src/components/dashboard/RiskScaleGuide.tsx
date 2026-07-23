import { Shield, AlertTriangle, AlertOctagon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/hooks/useI18n";
import { SEVERITY_COLORS } from "@/lib/constants";
import type { SeverityLevel } from "@/lib/types";

interface LevelConfig {
  level: SeverityLevel;
  translationKey: string;
  descKey: string;
  actionsKey: string;
  icon: React.ReactNode;
}

const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: "normal",
    translationKey: "severity.normal",
    descKey: "riskScale.normalDesc",
    actionsKey: "riskScale.normalActions",
    icon: <Shield className="h-5 w-5" />,
  },
  {
    level: "alert",
    translationKey: "severity.alert",
    descKey: "riskScale.alertDesc",
    actionsKey: "riskScale.alertActions",
    icon: <AlertTriangle className="h-5 w-5" />,
  },
  {
    level: "confirmed",
    translationKey: "severity.confirmed",
    descKey: "riskScale.confirmedDesc",
    actionsKey: "riskScale.confirmedActions",
    icon: <AlertOctagon className="h-5 w-5" />,
  },
];

export function RiskScaleGuide() {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("riskScale.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3">
          {LEVEL_CONFIGS.map(({ level, translationKey, descKey, actionsKey, icon }) => {
            const colors = SEVERITY_COLORS[level];
            return (
              <div
                key={level}
                className={`flex items-start gap-3 rounded-lg border p-3 ${colors.bg}`}
              >
                <div
                  className={`flex-shrink-0 mt-0.5 ${colors.text}`}
                  aria-hidden="true"
                >
                  {icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: colors.hex }}
                      aria-hidden="true"
                    />
                    <h3 className={`font-semibold text-sm ${colors.text}`}>
                      {t(translationKey)}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t(descKey)}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">
                    <span className="font-semibold">{t("riskScale.actions")}:</span>{" "}
                    {t(actionsKey)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
