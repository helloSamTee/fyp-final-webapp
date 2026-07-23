import type { CameraFeed, ApiResult } from "@/lib/types";
import { apiRequest } from "./api";

export async function getCameras(): Promise<ApiResult<CameraFeed[]>> {
  return apiRequest<CameraFeed[]>("/cameras");
}
