import type { District, ApiResult } from "@/lib/types";
import { apiRequest } from "./api";

export async function getDistricts(): Promise<ApiResult<District[]>> {
  return apiRequest<District[]>("/districts");
}
