import type { SocialPost, ApiResult } from "@/lib/types";
import { apiRequest } from "./api";

export async function getSocialPosts(): Promise<ApiResult<SocialPost[]>> {
  return apiRequest<SocialPost[]>("/social");
}
