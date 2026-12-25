import { useEffect, useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import { useAuth } from "@/hooks/useAuth";
import { validateSubscriptionForm } from "@/lib/validators";
import type { AlertSubscription } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { CheckCircle2, Bell } from "lucide-react";
import {
  isPushSupported,
  getNotificationPermission,
  requestNotificationPermission,
} from "@/services/pushNotifications";

interface SubscriptionFormProps {
  states: string[];
  districtsByState: Record<string, string[]>;
  existingSubscriptions: AlertSubscription[];
  onSubmit: (
    subscription: Omit<AlertSubscription, "subscriptionId" | "createdAt">
  ) => Promise<{ success: boolean }>;
}

type ThresholdOption = AlertSubscription["threshold"];

const THRESHOLD_OPTIONS: { value: ThresholdOption; labelKey: string }[] = [
  { value: "all", labelKey: "alerts.thresholdAll" },
  { value: "alert", labelKey: "alerts.thresholdAlert" },
  { value: "confirmed", labelKey: "alerts.thresholdConfirmed" },
];

export function SubscriptionForm({
  states,
  districtsByState,
  existingSubscriptions,
  onSubmit,
}: SubscriptionFormProps) {
  const { t } = useI18n();
  const { user, isAuthenticated } = useAuth();

  const [email, setEmail] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [threshold, setThreshold] = useState<ThresholdOption>("all");
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user?.email && !email) {
      setEmail(user.email);
    }
  }, [email, isAuthenticated, user?.email]);

  const effectiveEmail = email;

  const districts = selectedState
    ? districtsByState[selectedState] ?? []
    : [];

  function handleStateChange(state: string | null) {
    setSelectedState(state ?? "");
    setSelectedDistrict("");
    // Clear district error when state changes
    if (errors.district) {
      setErrors((prev) => {
        const { district: _, ...rest } = prev;
        return rest;
      });
    }
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    if (errors.email) {
      setErrors((prev) => {
        const { email: _, ...rest } = prev;
        return rest;
      });
    }
  }

  function handleDistrictChange(value: string | null) {
    setSelectedDistrict(value ?? "");
    if (errors.district) {
      setErrors((prev) => {
        const { district: _, ...rest } = prev;
        return rest;
      });
    }
  }

  async function handlePushToggle(enabled: boolean) {
    setPushError(null);
    if (enabled) {
      if (!isPushSupported()) {
        setPushError("Push notifications are not supported in this browser.");
        return;
      }
      const currentPermission = getNotificationPermission();
      if (currentPermission === "denied") {
        setPushError("Notifications are blocked. Please allow them in your browser settings and reload.");
        return;
      }
      // If permission hasn't been asked yet, ask now so the user sees the
      // browser prompt immediately instead of silently failing at submit time.
      if (currentPermission === "default") {
        const result = await requestNotificationPermission();
        if (result !== "granted") {
          setPushError("Notification permission was not granted. Push notifications will be disabled.");
          return;
        }
      }
    }
    setPushEnabled(enabled);
  }

  function resetForm() {
    setEmail("");
    setSelectedState("");
    setSelectedDistrict("");
    setThreshold("all");
    setPushEnabled(false);
    setPushError(null);
    setSubmitError(false);
    setErrors({});
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitSuccess(false);
    setSubmitError(false);

    const validation = validateSubscriptionForm({
      email: effectiveEmail,
      state: selectedState,
      district: selectedDistrict,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    // Check for duplicate subscription (same district)
    const alreadySubscribed = existingSubscriptions.some(
      (sub) => sub.district === selectedDistrict && sub.state === selectedState
    );
    if (alreadySubscribed) {
      setErrors({ district: "You are already subscribed to this district." });
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const result = await onSubmit({
        email: effectiveEmail,
        state: selectedState,
        district: selectedDistrict,
        threshold,
        pushEnabled,
      });

      if (result.success) {
        setSubmitSuccess(true);
        resetForm();
      } else {
        setSubmitError(true);
      }
    } catch {
      setSubmitError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitSuccess && (
        <Alert className="border-green-200 bg-green-50 text-green-800">
          <CheckCircle2 className="size-4" />
          <span className="ml-2">{t("alerts.subscribeSuccess")}</span>
        </Alert>
      )}

      {submitError && (
        <Alert className="border-red-200 bg-red-50 text-red-800">
          <span>{t("alerts.subscribeError")}</span>
        </Alert>
      )}

      {/* Email Address */}
      <div className="space-y-1.5">
        <Label htmlFor="subscription-email">{t("alerts.email")}</Label>
        <Input
          id="subscription-email"
          type="email"
          value={effectiveEmail}
          onChange={(e) => handleEmailChange(e.target.value)}
          placeholder={t("alerts.emailPlaceholder")}
          aria-invalid={!!errors.email}
          className={errors.email ? "border-destructive" : ""}
          readOnly={isAuthenticated && !!user?.email}
          disabled={isAuthenticated && !!user?.email}
        />
        {isAuthenticated && user?.email && (
          <p className="text-xs text-muted-foreground">Email is linked to your Google account</p>
        )}
        {errors.email && (
          <p className="text-xs text-destructive">{t("alerts.emailError")}</p>
        )}
      </div>

      {/* State */}
      <div className="space-y-1.5">
        <Label>{t("alerts.state")}</Label>
        <Select
          value={selectedState || undefined}
          onValueChange={handleStateChange}
        >
          <SelectTrigger className={`w-full ${errors.state ? "border-destructive" : ""}`}>
            <SelectValue placeholder={t("alerts.statePlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {states.map((state) => (
              <SelectItem key={state} value={state}>
                {state}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.state && (
          <p className="text-xs text-destructive">{errors.state}</p>
        )}
      </div>

      {/* District (cascading based on state) */}
      <div className="space-y-1.5">
        <Label>{t("alerts.district")}</Label>
        <Select
          value={selectedDistrict || undefined}
          onValueChange={handleDistrictChange}
          disabled={!selectedState}
        >
          <SelectTrigger className={`w-full ${errors.district ? "border-destructive" : ""}`}>
            <SelectValue placeholder={t("alerts.districtPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {districts.map((district) => (
              <SelectItem key={district} value={district}>
                {district}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.district && (
          <p className="text-xs text-destructive">{errors.district}</p>
        )}
      </div>

      {/* Warning Threshold */}
      <div className="space-y-1.5">
        <Label>{t("alerts.threshold")}</Label>
        <Select
          value={threshold}
          onValueChange={(val) => { if (val) setThreshold(val as ThresholdOption); }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {THRESHOLD_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Push Notifications Toggle */}
      <div className="flex items-center justify-between rounded-md border p-3">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-muted-foreground" />
          <Label htmlFor="push-notifications" className="cursor-pointer">
            {t("alerts.pushNotifications")}
          </Label>
        </div>
        <Switch
          id="push-notifications"
          checked={pushEnabled}
          onCheckedChange={handlePushToggle}
        />
      </div>
      {pushError && (
        <p className="text-xs text-destructive">{pushError}</p>
      )}

      {/* Subscribe Button */}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? t("alerts.subscribing") : t("alerts.subscribe")}
      </Button>
    </form>
  );
}
