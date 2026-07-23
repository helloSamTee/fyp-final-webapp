import { useState, useEffect, useMemo } from "react";
import { useI18n } from "@/hooks/useI18n";
import { useFloodData } from "@/hooks/useFloodData";
import { useAuth } from "@/hooks/useAuth";
import { usePublicPosts } from "@/hooks/usePublicPosts";
import { submitReport, getCitizenReports } from "@/services/reportApi";
import type { ReportSubmitResult } from "@/services/reportApi";
import type { ReportFormData, CitizenReport } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ReportForm } from "./ReportForm";
import { GroundTruthStream } from "./GroundTruthStream";

export function ReportPage() {
  const { t } = useI18n();
  const { districts } = useFloodData();
  const { user, isAuthenticated } = useAuth();
  const [reports, setReports] = useState<CitizenReport[]>([]);

  // Fetch recent public posts (last 3 hours) — uses same cache as map tab
  const {
    userReports: recentUserReports,
    refetch: refetchPosts,
  } = usePublicPosts({
    hour: 3,
  });

  // Transform API user reports into CitizenReport shape for GroundTruthStream
  const liveReports: CitizenReport[] = useMemo(() => {
    return recentUserReports.map((post) => ({
      id: post.id,
      fullName: post.fullName || "Anonymous",
      contactNumber: post.contactNumber || "",
      district: post.district || "",
      severity: (post.severity as CitizenReport["severity"]) || "moderate",
      landmark: post.landmark || "",
      description: post.description || "",
      imageFileKey: post.imageUrl
        ? post.imageUrl.startsWith("http")
          ? post.imageUrl
          : `https://floodfyp-user-reports.s3.amazonaws.com/${post.imageUrl}`
        : undefined,
      timestamp: post.timestamp || post.created_at || new Date().toISOString(),
      verified: post.moderation?.isFloodRelated === 1,
    }));
  }, [recentUserReports]);

  // Derive unique states and district-by-state mapping from flood data
  const { states, districtsByState } = useMemo(() => {
    const stateSet = new Set<string>();
    const mapping: Record<string, string[]> = {};

    for (const district of districts) {
      stateSet.add(district.state);
      if (!mapping[district.state]) {
        mapping[district.state] = [];
      }
      if (!mapping[district.state].includes(district.name)) {
        mapping[district.state].push(district.name);
      }
    }

    const sortedStates = Array.from(stateSet).sort();
    // Sort districts within each state
    for (const state of sortedStates) {
      mapping[state]?.sort();
    }

    return { states: sortedStates, districtsByState: mapping };
  }, [districts]);

  useEffect(() => {
    // Also fetch from the existing reports API as a fallback/supplement
    getCitizenReports().then(setReports).catch(() => {});
  }, []);

  async function handleSubmit(data: ReportFormData): Promise<ReportSubmitResult> {
    const result = await submitReport(data);
    if (result.success) {
      // Refresh both sources after successful submission
      const updatedReports = await getCitizenReports();
      setReports(updatedReports);
      refetchPosts();
    }
    return result;
  }

  // Compute default full name from auth (Requirement 10.1, 10.2)
  const defaultFullName = isAuthenticated
    ? (user?.name || user?.email || "")
    : undefined;

  return (
    <div className="p-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("report.title")}</h1>
        <p className="text-muted-foreground">{t("report.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Report Form */}
        <Card>
          <CardHeader>
            <CardTitle>{t("report.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ReportForm
              states={states}
              districtsByState={districtsByState}
              onSubmit={handleSubmit}
              defaultFullName={defaultFullName}
            />
          </CardContent>
        </Card>

        {/* Ground Truth Stream - Live reports from public-post API */}
        <GroundTruthStream reports={liveReports.length > 0 ? liveReports : reports} />
      </div>
    </div>
  );
}
