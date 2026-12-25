import type { CitizenReport, ReportFormData } from "@/lib/types";

import { IS_MOCK_MODE } from "@/services/mockMode";
import * as mockReports from "./mock/reports";

const REPORT_API_BASE_URL = import.meta.env.VITE_REPORT_API_BASE_URL || "";

/**
 * Get a presigned S3 URL for uploading a report image.
 * Lambda returns { uploadUrl, fileKey }.
 */
async function getPresignedImageUrl(state: string, district: string): Promise<{ uploadUrl: string; fileKey: string }> {
  const response = await fetch(`${REPORT_API_BASE_URL}/report-image`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      "state": state,
      "district": district,
    }), 
  });

  if (!response.ok) {
    throw new Error(`Failed to get presigned URL: ${response.status}`);
  }

  return response.json();
}

/**
 * Upload an image file to S3 using the presigned URL.
 */
async function uploadImageToS3(presignedUrl: string, file: File): Promise<void> {
  const response = await fetch(presignedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "image/jpeg",
    },
    body: file,
  });

  if (!response.ok) {
    throw new Error(`Failed to upload image to S3: ${response.status}`);
  }
}

export interface ReportSubmitResult {
  success: boolean;
  reportId?: string;
  error?: string;
  reason?: string;
}

/**
 * Submit a flood report to the API.
 * If an image is attached, uploads it to S3 first via presigned URL.
 */
export async function submitReport(data: ReportFormData): Promise<ReportSubmitResult> {
  if (IS_MOCK_MODE) {
    const result = await mockReports.submitReport(data);
    return { success: result.success, reportId: `mock-${Date.now()}` };
  }
  try {
    let imageFileKey: string | undefined;

    // Step 1: Upload image if present
    if (data.image) {
      const { uploadUrl, fileKey } = await getPresignedImageUrl(
        data.state,
        data.district
      );
      await uploadImageToS3(uploadUrl, data.image);
      imageFileKey = fileKey;
    }

    // Step 2: Submit the report
    const reportPayload: Record<string, unknown> = {
      fullName: data.fullName,
      contactNumber: data.contactNumber,
      state: data.state,
      district: data.district,
      severity: data.severity,
      landmark: data.landmark,
      description: data.description,
      imageFileKey,
    };

    // Include coordinates if available
    if (data.latitude != null && data.longitude != null) {
      reportPayload.latitude = data.latitude;
      reportPayload.longitude = data.longitude;
    }

    console.log("[ReportAPI] Submitting report:", reportPayload);
    const response = await fetch(`${REPORT_API_BASE_URL}/reports`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reportPayload),
    });

    const responseData = await response.json().catch(() => null);
    console.log("[ReportAPI] Response:", responseData);

    if (!response.ok || (responseData && !responseData.success)) {
      return {
        success: false,
        error: responseData?.error,
        reason: responseData?.reason,
      };
    }

    return { success: true, reportId: responseData?.reportId };
  } catch (error) {
    console.error("[ReportAPI] Error submitting report:", error);
    return { success: false };
  }
}

/**
 * Fetch all recent citizen reports from the API.
 */
export async function getCitizenReports(): Promise<CitizenReport[]> {
  if (IS_MOCK_MODE) return mockReports.getCitizenReports();
  try {
    const response = await fetch(`${REPORT_API_BASE_URL}/reports`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      console.error("[ReportAPI] Fetch reports failed:", response.status);
      return [];
    }

    const data = await response.json();
    // Normalize the response to match CitizenReport interface
    return Array.isArray(data) ? data : (data.reports ?? []);
  } catch (error) {
    console.error("[ReportAPI] Error fetching reports:", error);
    return [];
  }
}
