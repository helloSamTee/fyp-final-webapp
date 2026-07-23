import { useState, useCallback, useEffect } from "react";
import { AlertTriangle, X, CheckCircle } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import { useFloodData } from "@/hooks/useFloodData";
import { useUserDistrict } from "@/hooks/useUserDistrict";
import { submitFloodConfirmation } from "@/services/floodConfirmationApi";

type BannerState = "prompt" | "submitting" | "thanked" | "dismissed";

const STORAGE_KEY_PREFIX = "flood_banner_responded_";

/** Returns a stable key for the current district + hour bucket combination. */
function getBannerStorageKey(districtId: string, hourBucket: string): string {
  return `${STORAGE_KEY_PREFIX}${districtId}_${hourBucket}`;
}

/**
 * FloodAlertBanner — a Waze-style crowdsourced verification banner.
 *
 * Appears above the flood map when the user is physically located in a
 * district that currently has "alert" (warning) or "confirmed" status.
 * Asks the user to confirm whether flooding is occurring, similar to
 * how Waze asks drivers about traffic conditions ahead.
 *
 * On "Yes" or "No" response, calls the confirmation API endpoint
 * (same endpoint used by email confirmation links in the hourly-alerts Lambda).
 *
 * The response is persisted in localStorage so the banner does not re-appear
 * within the same hour bucket once the user has already responded or dismissed.
 */
export function FloodAlertBanner() {
  const { t } = useI18n();
  const { districts, hourBucket } = useFloodData();
  const { userDistrict } = useUserDistrict(districts);

  const [bannerState, setBannerState] = useState<BannerState>("prompt");

  // Sync with localStorage whenever the district or hour bucket changes.
  // If the user already responded for this district+hour, start as dismissed.
  useEffect(() => {
    if (!userDistrict || !hourBucket) return;
    const key = getBannerStorageKey(userDistrict.id, hourBucket);
    if (localStorage.getItem(key)) {
      setBannerState("dismissed");
    } else {
      setBannerState("prompt");
    }
  }, [userDistrict?.id, hourBucket]);

  const persistResponse = useCallback(
    (districtId: string, bucket: string) => {
      const key = getBannerStorageKey(districtId, bucket);
      localStorage.setItem(key, "1");
    },
    []
  );

  const handleResponse = useCallback(
    async (response: "yes" | "no") => {
      if (!userDistrict || !hourBucket) return;

      setBannerState("submitting");
      // Persist immediately so re-renders don't re-show the prompt
      persistResponse(userDistrict.id, hourBucket);

      try {
        await submitFloodConfirmation({
          districtId: userDistrict.id,
          hourBucket,
          response,
        });
        setBannerState("thanked");
        // Auto-dismiss after 4 seconds
        setTimeout(() => setBannerState("dismissed"), 4000);
      } catch {
        // On failure, still show thanks (best-effort crowdsourcing)
        setBannerState("thanked");
        setTimeout(() => setBannerState("dismissed"), 4000);
      }
    },
    [userDistrict, hourBucket, persistResponse]
  );

  const handleDismiss = useCallback(() => {
    if (userDistrict && hourBucket) {
      persistResponse(userDistrict.id, hourBucket);
    }
    setBannerState("dismissed");
  }, [userDistrict, hourBucket, persistResponse]);

  // Don't show if:
  // - Banner was dismissed
  // - No user district detected
  // - District is "normal" (no alert/flood activity)
  if (bannerState === "dismissed") return null;
  if (!userDistrict) return null;
  if (userDistrict.severity === "normal") return null;

  const isConfirmed = userDistrict.severity === "confirmed";
  const districtLabel = `${userDistrict.name}, ${userDistrict.state}`;

  // Thank-you state
  if (bannerState === "thanked") {
    return (
      <div className="relative mx-auto w-full max-w-4xl rounded-lg border border-green-300 bg-green-50 px-4 py-3 shadow-md">
        <div className="flex items-center gap-3">
          <CheckCircle className="h-5 w-5 flex-shrink-0 text-green-600" />
          <p className="text-sm font-medium text-green-800">
            {t("banner.thankYou")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative mx-auto w-full max-w-4xl rounded-lg border px-4 py-3 shadow-md ${
        isConfirmed
          ? "border-red-300 bg-red-50"
          : "border-amber-300 bg-amber-50"
      }`}
      role="alert"
      aria-live="polite"
    >
      {/* Dismiss button */}
      <button
        onClick={handleDismiss}
        className="absolute right-2 top-2 rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
        aria-label={t("common.close")}
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        {/* Icon + message */}
        <div className="flex items-center gap-2">
          <AlertTriangle
            className={`h-5 w-5 flex-shrink-0 ${
              isConfirmed ? "text-red-600" : "text-amber-600"
            }`}
          />
          <p
            className={`text-sm font-medium ${
              isConfirmed ? "text-red-800" : "text-amber-800"
            }`}
          >
            {isConfirmed
              ? t("banner.confirmedQuestion").replace("{district}", districtLabel)
              : t("banner.alertQuestion").replace("{district}", districtLabel)}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            onClick={() => handleResponse("yes")}
            disabled={bannerState === "submitting"}
            className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
          >
            {t("banner.yesFlooding")}
          </button>
          <button
            onClick={() => handleResponse("no")}
            disabled={bannerState === "submitting"}
            className="inline-flex items-center gap-1 rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-green-700 disabled:opacity-50"
          >
            {t("banner.noFlooding")}
          </button>
        </div>
      </div>
    </div>
  );
}
