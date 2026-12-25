/**
 * Flood Confirmation API service.
 *
 * Submits a user's crowdsourced flood confirmation ("yes" or "no")
 * for their current district to the same confirmation endpoint used
 * by the email-based alert system (floodfyp-hourly-alerts Lambda).
 *
 * This mirrors the Waze-style "Is there flooding in your area?" prompt,
 * letting nearby users verify or deny flooding conditions in real time.
 */

import { IS_MOCK_MODE } from "@/services/mockMode";
import { simulateDelay } from "./mock/helpers";

const CONFIRMATION_API_URL = import.meta.env.VITE_CONFIRMATION_API_URL
  || "https://r4lofd5rw0.execute-api.us-east-1.amazonaws.com/Stage/confirm";

interface FloodConfirmationParams {
  districtId: string;
  hourBucket: string;
  response: "yes" | "no";
  /** Authenticated subscriber email used for backend deduplication and tracking. */
  subscriberId: string;
}

/**
 * Submit a flood confirmation response.
 *
 * Hits the same confirmation endpoint that the email yes/no links use.
 * This allows web users on the map to contribute crowdsourced verification
 * alongside email subscribers.
 */
export async function submitFloodConfirmation(
  params: FloodConfirmationParams
): Promise<void> {
  const { districtId, hourBucket, response, subscriberId } = params;
  if (IS_MOCK_MODE) {
    await simulateDelay(200, 500);
    return;
  }

  const url = new URL(CONFIRMATION_API_URL);
  url.searchParams.set("district_id", districtId);
  url.searchParams.set("hour_bucket", hourBucket);
  url.searchParams.set("subscriber_id", subscriberId);
  url.searchParams.set("response", response);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Confirmation API returned ${res.status}`);
  }
}

/**
 * Check whether this authenticated subscriber has already responded for an
 * hourly district bucket. The history endpoint reads the confirmations table
 * without changing the vote counters.
 */
export async function hasFloodConfirmation(params: {
  districtId: string;
  hourBucket: string;
  subscriberId: string;
}): Promise<boolean> {
  if (IS_MOCK_MODE) return false;
  const { districtId, hourBucket, subscriberId } = params;
  const url = new URL(CONFIRMATION_API_URL);
  url.searchParams.set("district_id", districtId);
  url.searchParams.set("hour_bucket", hourBucket);
  url.searchParams.set("subscriber_id", subscriberId);
  url.searchParams.set("action", "check_history");

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Confirmation history API returned ${res.status}`);
  }

  const body = (await res.json()) as { responded?: boolean };
  return body.responded === true;
}
