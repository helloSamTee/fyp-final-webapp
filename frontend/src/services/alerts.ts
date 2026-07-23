import type { AlertSubscription, ApiResult } from "@/lib/types";
import { apiRequest } from "./api";

export async function getAlertSubscriptions(): Promise<
  ApiResult<AlertSubscription[]>
> {
  return apiRequest<AlertSubscription[]>("/alerts");
}

export async function createAlertSubscription(
  data: Omit<AlertSubscription, "id" | "createdAt">
): Promise<ApiResult<AlertSubscription>> {
  return apiRequest<AlertSubscription>("/alerts", {
    method: "POST",
    body: data,
  });
}

export async function deleteAlertSubscription(
  id: string
): Promise<ApiResult<void>> {
  return apiRequest<void>(`/alerts/${id}`, {
    method: "DELETE",
  });
}
