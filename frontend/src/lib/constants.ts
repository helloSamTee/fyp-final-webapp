import type { SeverityLevel, ReportSeverity } from "./types";

export const SEVERITY_COLORS: Record<SeverityLevel, { bg: string; text: string; hex: string }> = {
  normal:    { bg: "bg-green-100",  text: "text-green-800",  hex: "#22c55e" },
  alert:     { bg: "bg-amber-100",  text: "text-amber-800",  hex: "#f59e0b" },
  confirmed: { bg: "bg-red-100",    text: "text-red-800",    hex: "#ef4444" },
};

export const REPORT_SEVERITY_COLORS: Record<ReportSeverity, { bg: string; text: string; hex: string }> = {
  minor:    { bg: "bg-blue-100",   text: "text-blue-800",   hex: "#3b82f6" },
  moderate: { bg: "bg-amber-100",  text: "text-amber-800",  hex: "#f59e0b" },
  severe:   { bg: "bg-red-100",    text: "text-red-800",    hex: "#ef4444" },
};

export const MAP_CENTER: [number, number] = [4.2105, 108.9758]; // Malaysia center
export const MAP_DEFAULT_ZOOM = 6;

export const ROUTES = {
  MAP: "/map",
  DASHBOARD: "/dashboard",
  REPORT: "/report",
  ALERTS: "/alerts",
  CHATBOT: "/chatbot",
} as const;
