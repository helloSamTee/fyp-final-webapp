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

const CONFIRMATION_API_URL = import.meta.env.VITE_CONFIRMATION_API_URL
  || "https://r4lofd5rw0.execute-api.us-east-1.amazonaws.com/Stage/confirm";

interface FloodConfirmationParams {
  districtId: string;
  hourBucket: string;
  response: "yes" | "no";
  /** Optional subscriber ID — defaults to "anonymous-web-user" for non-authenticated users */
  subscriberId?: string;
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

  const url = new URL(CONFIRMATION_API_URL);
  url.searchParams.set("district_id", districtId);
  url.searchParams.set("hour_bucket", hourBucket);
  url.searchParams.set("subscriber_id", subscriberId || "anonymous-web-user");
  url.searchParams.set("response", response);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Confirmation API returned ${res.status}`);
  }
}
