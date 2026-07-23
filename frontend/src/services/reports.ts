import type { CitizenReport, ReportFormData, ApiResult } from "@/lib/types";
import { apiRequest } from "./api";

export async function getReports(): Promise<ApiResult<CitizenReport[]>> {
  return apiRequest<CitizenReport[]>("/reports");
}

export async function submitReport(
  data: ReportFormData
): Promise<ApiResult<CitizenReport>> {
  return apiRequest<CitizenReport>("/reports", {
    method: "POST",
    body: data,
  });
}
