import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";

import { useFloodData } from "@/hooks/useFloodData";
import { useI18n } from "@/hooks/useI18n";
import { useDashboardData } from "@/hooks/useDashboardData";
import { usePublicPosts } from "@/hooks/usePublicPosts";
import type { TimePeriod } from "@/lib/types";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

import { DistrictSelector } from "./DistrictSelector";
import { TimePeriodSelector } from "./TimePeriodSelector";
import { OpenMeteoChart } from "./OpenMeteoChart";
import { PRABNWaterLevelChart } from "./PRABNWaterLevelChart";
import { PRABNRainfallChart } from "./PRABNRainfallChart";
import { FloodDecisionTimeline } from "./FloodDecisionTimeline";
import { PublicPostsSection } from "./PublicPostsSection";

export function Dashboard() {
  const { t } = useI18n();
  const { districts } = useFloodData();

  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(null);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("7d");

  const { filteredData, loading, error, refetch } = useDashboardData(
    selectedDistrictId,
    timePeriod
  );

  // Find the district object (used for display elsewhere if needed)
  const selectedDistrict = districts.find((d) => d.id === selectedDistrictId);
  // Suppress unused warning — kept for potential future use
  void selectedDistrict;

  // Fetch public posts for the selected district (past 30 days = 720 hours)
  const {
    rawPosts,
    userReports,
    loading: postsLoading,
    error: postsError,
  } = usePublicPosts({
    hour: 720,
    districtId: selectedDistrictId ?? null,
    enabled: !!selectedDistrictId,
  });

  // Separate raw social media posts for the rich display
  const rawSocialPosts = rawPosts.filter((p) => p.source === "social_media");

  return (
    <div className="space-y-6 p-4">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold">{t("dashboard.title")}</h1>
      </div>

      {/* Controls: District Selector + Time Period Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <DistrictSelector
          districts={districts}
          selectedDistrictId={selectedDistrictId}
          onSelect={setSelectedDistrictId}
        />
        <TimePeriodSelector value={timePeriod} onChange={setTimePeriod} />
      </div>

      {/* Flood Decision Timeline - always visible, prompts to select district if none */}
      <FloodDecisionTimeline
        districtId={selectedDistrictId}
        timePeriod={timePeriod}
      />

      {/* Loading State */}
      {loading && selectedDistrictId && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">
            {t("dashboard.loading")}
          </span>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={refetch}>
              {t("common.retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Sensor Charts - Three charts displayed simultaneously */}
      {!loading && !error && selectedDistrictId && filteredData && (
        <div className="grid gap-6 lg:grid-cols-1 xl:grid-cols-3">
          <div className="overflow-x-auto rounded-lg border border-border flex flex-col h-full">
            <div className="min-w-[480px] flex flex-col flex-1">
              <OpenMeteoChart
                data={filteredData.openMeteo}
                timePeriod={timePeriod}
              />
            </div>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border flex flex-col h-full">
            <div className="min-w-[480px] flex flex-col flex-1">
              <PRABNWaterLevelChart
                data={filteredData.prabnWaterLevel}
                timePeriod={timePeriod}
              />
            </div>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border flex flex-col h-full">
            <div className="min-w-[480px] flex flex-col flex-1">
              <PRABNRainfallChart
                data={filteredData.prabnRainfall}
                timePeriod={timePeriod}
              />
            </div>
          </div>
        </div>
      )}

      {/* Empty state when no district is selected */}
      {/* {!loading && !error && !filteredData && !selectedDistrictId && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">
            {t("dashboard.selectDistrict")}
          </p>
        </div>
      )} */}

      {/* Public Posts Section - Only show when a district is selected */}
      {selectedDistrictId && (
        <div className="grid gap-6 lg:grid-cols-1">
          <PublicPostsSection
            socialPosts={rawSocialPosts}
            userReports={userReports}
            loading={postsLoading}
            error={postsError}
            timePeriod={timePeriod}
          />
        </div>
      )}
    </div>
  );
}
