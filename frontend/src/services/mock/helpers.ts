import type { SeverityLevel } from "@/lib/types";

/**
 * Simulates an API call delay with configurable min/max bounds.
 * Used by all mock service functions to match real async API patterns.
 */
export function simulateDelay(minMs = 200, maxMs = 800): Promise<void> {
  const delay = Math.random() * (maxMs - minMs) + minMs;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Returns a random integer between min (inclusive) and max (inclusive).
 */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Returns a random floating-point number between min (inclusive) and max (exclusive).
 */
export function randomFloat(min: number, max: number, decimals = 2): number {
  const value = Math.random() * (max - min) + min;
  return Number(value.toFixed(decimals));
}

/**
 * Returns a random item from the given array.
 */
export function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Returns multiple random items from the given array (without duplicates).
 */
export function randomItems<T>(items: T[], count: number): T[] {
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, items.length));
}

/**
 * Generates a random date within the given range.
 */
export function randomDate(start: Date, end: Date): Date {
  const startTime = start.getTime();
  const endTime = end.getTime();
  return new Date(startTime + Math.random() * (endTime - startTime));
}

/**
 * Generates a random ISO 8601 timestamp within the given range.
 * Defaults to the last 24 hours if no range is provided.
 */
export function randomTimestamp(
  start?: Date,
  end?: Date
): string {
  const now = new Date();
  const defaultStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return randomDate(start ?? defaultStart, end ?? now).toISOString();
}

/**
 * Generates a random unique ID string (UUID-like format).
 */
export function randomId(): string {
  return crypto.randomUUID?.() ?? generateFallbackId();
}

function generateFallbackId(): string {
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  const segment = (len: number) => Array.from({ length: len }, hex).join("");
  return `${segment(8)}-${segment(4)}-${segment(4)}-${segment(4)}-${segment(12)}`;
}

/**
 * Returns a random severity level.
 */
export function randomSeverity(): SeverityLevel {
  return randomItem<SeverityLevel>(["normal", "alert", "confirmed"]);
}

/**
 * Returns a weighted random severity level.
 * By default, most districts are normal/alert with fewer confirmed.
 */
export function randomWeightedSeverity(
  weights: Record<SeverityLevel, number> = {
    normal: 0.5,
    alert: 0.35,
    confirmed: 0.15,
  }
): SeverityLevel {
  const rand = Math.random();
  let cumulative = 0;
  for (const [level, weight] of Object.entries(weights)) {
    cumulative += weight;
    if (rand <= cumulative) {
      return level as SeverityLevel;
    }
  }
  return "normal";
}

/**
 * Returns a random boolean with optional probability of being true.
 */
export function randomBoolean(probability = 0.5): boolean {
  return Math.random() < probability;
}

/**
 * Generates a random Malaysian phone number string.
 */
export function randomPhoneNumber(): string {
  const prefixes = ["011", "012", "013", "014", "016", "017", "018", "019"];
  const prefix = randomItem(prefixes);
  const digits = Array.from({ length: 7 + randomInt(0, 1) }, () =>
    randomInt(0, 9)
  ).join("");
  return `${prefix}-${digits}`;
}

/**
 * Generates a placeholder image as an inline SVG data URI (no network request).
 */
export function randomImageUrl(width = 640, height = 480): string {
  const hue = randomInt(180, 220);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="100%" height="100%" fill="hsl(${hue},40%,75%)"/>` +
    `<text x="50%" y="50%" font-family="sans-serif" font-size="${Math.round(width / 16)}" fill="hsl(${hue},40%,30%)" text-anchor="middle" dominant-baseline="middle">Mock image</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
