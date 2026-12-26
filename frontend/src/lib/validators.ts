// src/lib/validators.ts
import type { ReportFormData } from "./types";

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateReportForm(data: ReportFormData): ValidationResult {
  const errors: Record<string, string> = {};
  if (!data.fullName.trim()) errors.fullName = "Full name is required";
  if (!data.contactNumber.trim())
    errors.contactNumber = "Contact number is required";
  if (!data.district) errors.district = "District is required";
  if (!data.severity) errors.severity = "Flood severity is required";
  if (!data.description) errors.description = "Flood description is required";
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCapturedPhoto(file: File): {
  valid: boolean;
  error?: string;
} {
  const ACCEPTED_TYPES = ["image/jpeg"];
  const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4MB
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "Only camera-captured JPEG images are accepted",
    };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { valid: false, error: "Photo size must not exceed 4MB" };
  }
  return { valid: true };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateSubscriptionForm(data: {
  email: string;
  state: string;
  district: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!validateEmail(data.email))
    errors.email = "Please enter a valid email address";
  if (!data.state) errors.state = "State is required";
  if (!data.district) errors.district = "District is required";
  return { valid: Object.keys(errors).length === 0, errors };
}
