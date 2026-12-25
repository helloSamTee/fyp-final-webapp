import { useI18n } from "@/hooks/useI18n";
import type { AlertSubscription } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Mail, MapPin } from "lucide-react";

function confirmSubscriptionDeletion(subscription: AlertSubscription): boolean {
  const location = `${subscription.state} — ${subscription.district}`;
  return window.confirm(`Delete this alert subscription for ${location}?`);
}

interface ActiveChannelsListProps {
  subscriptions: AlertSubscription[];
  onDelete: (id: string) => void;
}

const THRESHOLD_LABELS: Record<AlertSubscription["threshold"], string> = {
  all: "alerts.thresholdAll",
  "alert": "alerts.thresholdAlert",
  "confirmed": "alerts.thresholdConfirmed",
};

export function ActiveChannelsList({
  subscriptions,
  onDelete,
}: ActiveChannelsListProps) {
  const { t } = useI18n();

  if (subscriptions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("channels.noSubscriptions")}
      </p>
    );
  }

  return (
    <ul className="space-y-3" aria-label={t("channels.title")}>
      {subscriptions.map((sub) => (
        <li
          key={sub.subscriptionId}
          className="flex items-start justify-between gap-3 rounded-md border p-3"
        >
          <div className="space-y-1.5 min-w-0 flex-1">
            {/* Email */}
            <div className="flex items-center gap-1.5">
              <Mail className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="text-sm font-medium truncate">{sub.email}</span>
            </div>

            {/* State & District */}
            <div className="flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="text-sm text-muted-foreground truncate">
                {sub.state} — {sub.district}
              </span>
            </div>

            {/* Threshold Badge */}
            <Badge variant="secondary" className="text-xs">
              {t(THRESHOLD_LABELS[sub.threshold])}
            </Badge>
          </div>

          {/* Delete Button */}
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 size-8 text-muted-foreground hover:text-destructive"
            onClick={() => {
              if (confirmSubscriptionDeletion(sub)) {
                onDelete(sub.subscriptionId);
              }
            }}
            aria-label={`${t("channels.delete")} ${sub.email}`}
          >
            <Trash2 className="size-4" />
          </Button>
        </li>
      ))}
    </ul>
  );
}
