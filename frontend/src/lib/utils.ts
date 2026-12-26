import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { District, SeverityLevel, StatusSummary } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function computeStatusSummary(districts: District[]): StatusSummary {
  return districts.reduce(
    (acc, d) => {
      switch (d.severity) {
        case "confirmed":
          acc.confirmed++;
          break;
        case "alert":
          acc.alert++;
          break;
        default:
          acc.normal++;
      }
      return acc;
    },
    { confirmed: 0, alert: 0, normal: 0 }
  );
}

export function getMaxSeverity(districts: District[]): SeverityLevel {
  const priority: SeverityLevel[] = ["confirmed", "alert", "normal"];
  for (const level of priority) {
    if (districts.some((d) => d.severity === level)) return level;
  }
  return "normal";
}

export function filterDistrictsByName(
  districts: District[],
  query: string
): District[] {
  const lower = query.toLowerCase().trim();
  if (!lower) return districts;
  return districts.filter(
    (d) =>
      d.name.toLowerCase().includes(lower) ||
      d.state.toLowerCase().includes(lower)
  );
}

export function filterDistrictsBySeverity(
  districts: District[],
  severity: SeverityLevel | "all"
): District[] {
  if (severity === "all") return districts;
  return districts.filter((d) => d.severity === severity);
}

export function getDistrictsForState(
  districts: District[],
  state: string
): string[] {
  return districts
    .filter((d) => d.state === state)
    .map((d) => d.name)
    .sort();
}
