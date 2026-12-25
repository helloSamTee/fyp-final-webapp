import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/hooks/useI18n";
import { useAuth } from "@/hooks/useAuth";
import { validateReportForm } from "@/lib/validators";
import { resolveReportCoordinates } from "@/lib/districtCoordinates";
import type { ReportFormData, ReportSeverity } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { CheckCircle2, MapPin, Loader2 } from "lucide-react";
import { IS_MOCK_MODE } from "@/services/mockMode";
import { CameraCapture } from "./CameraCapture";

interface ReportSubmitResult {
  success: boolean;
  error?: string;
  reason?: string;
}

interface ReportFormProps {
  states: string[];
  districtsByState: Record<string, string[]>;
  onSubmit: (data: ReportFormData) => Promise<ReportSubmitResult>;
  defaultFullName?: string;
}

const SEVERITY_OPTIONS: { value: ReportSeverity; label: string }[] = [
  { value: "minor", label: "Minor" },
  { value: "moderate", label: "Moderate" },
  { value: "severe", label: "Severe" },
];

const initialFormData: ReportFormData = {
  fullName: "",
  contactNumber: "",
  state: "",
  district: "",
  severity: "",
  landmark: "",
  description: "",
  image: null,
  latitude: undefined,
  longitude: undefined,
};

/**
 * Find the best match for a Nominatim value against available dropdown options.
 * Uses case-insensitive substring matching.
 */
function findBestMatch(value: string, options: string[]): string | null {
  if (!value || !options.length) return null;
  const lower = value.toLowerCase();
  // Exact match first
  const exact = options.find((o) => o.toLowerCase() === lower);
  if (exact) return exact;
  // Substring match (option contains the value or vice versa)
  const partial = options.find(
    (o) => o.toLowerCase().includes(lower) || lower.includes(o.toLowerCase())
  );
  return partial ?? null;
}

/**
 * Reverse geocode coordinates using OpenStreetMap Nominatim (free, no API key).
 */
async function reverseGeocode(lat: number, lon: number): Promise<{
  state: string;
  district: string;
  landmark: string;
} | null> {
  if (IS_MOCK_MODE) return null; // no external calls in mock mode
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&accept-language=en`,
      { headers: { "User-Agent": "BanjirIntelligence/1.0" } }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const address = data.address ?? {};
    console.log(address);

    // Build landmark string, skipping empty/undefined fields
    const landmarkParts = [
      address.shop,
      address.road,
      address.suburb,
      address.neighbourhood,
    ].filter(Boolean);

    return {
      state: address.state ?? "",
      district: address.city ?? address.county ?? address.town ?? "",
      landmark: landmarkParts.join(", "),
    };
  } catch {
    return null;
  }
}

/**
 * Forward geocode a landmark/address string to get coordinates.
 * Used when the user manually enters a landmark.
 */
async function forwardGeocode(query: string): Promise<{ lat: number; lon: number } | null> {
  if (IS_MOCK_MODE) return null; // no external calls in mock mode
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&accept-language=en`,
      { headers: { "User-Agent": "BanjirIntelligence/1.0" } }
    );
    if (!response.ok) return null;
    const results = await response.json();
    if (results.length === 0) return null;
    return { lat: parseFloat(results[0].lat), lon: parseFloat(results[0].lon) };
  } catch {
    return null;
  }
}

export function ReportForm({ states, districtsByState, onSubmit, defaultFullName }: ReportFormProps) {
  const { t } = useI18n();
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState<ReportFormData>(initialFormData);
  const [selectedState, setSelectedState] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Track whether the user has manually typed into the fullName field
  const userHasTypedName = useRef(false);

  // Pre-fill fullName from auth when defaultFullName changes,
  // but only if the user has not already typed a value (Requirement 10.4)
  useEffect(() => {
    if (defaultFullName && !userHasTypedName.current) {
      setFormData((prev) => ({ ...prev, fullName: defaultFullName }));
    }
  }, [defaultFullName]);

  const districts = selectedState ? districtsByState[selectedState] ?? [] : [];

  function handleStateChange(state: string | null) {
    if (!state) return;
    setSelectedState(state);
    // Reset district when state changes and update formData state
    setFormData((prev) => ({ ...prev, state, district: "" }));
    // Clear district error when state changes
    setErrors((prev) => {
      const { district: _, ...rest } = prev;
      return rest;
    });
  }

  function handleFieldChange(field: keyof ReportFormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Track manual user input in the fullName field (Requirement 10.4)
    if (field === "fullName") {
      userHasTypedName.current = true;
    }
    // Clear field error on change
    if (errors[field]) {
      setErrors((prev) => {
        const { [field]: _, ...rest } = prev;
        return rest;
      });
    }
  }

  function handleImageChange(file: File | null) {
    setFormData((prev) => ({ ...prev, image: file }));
  }

  async function handleUseLocation() {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by this browser.");
      return;
    }

    setLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const result = await reverseGeocode(latitude, longitude);

        if (!result) {
          setLocationError("Could not determine your location. Please fill in manually.");
          setLocating(false);
          return;
        }

        // Match against available dropdown options
        let matchedState = findBestMatch(result.state, states);
        let matchedDistrict: string | null = null;

        if (matchedState) {
          const availableDistricts = districtsByState[matchedState] ?? [];
          matchedDistrict = findBestMatch(result.district, availableDistricts);
        } else if (result.district) {
          // State not found — reverse-engineer by searching all states for the district
          for (const state of states) {
            const allDistricts = districtsByState[state] ?? [];
            const found = findBestMatch(result.district, allDistricts);
            if (found) {
              matchedState = state;
              matchedDistrict = found;
              break;
            }
          }
        }

        if (matchedState) {
          setSelectedState(matchedState);
          setFormData((prev) => ({
            ...prev,
            state: matchedState!,
            district: matchedDistrict ?? "",
            landmark: result.landmark || prev.landmark,
            latitude,
            longitude,
          }));
        } else {
          // Neither state nor district could be resolved
          setFormData((prev) => ({
            ...prev,
            landmark: result.landmark || prev.landmark,
            latitude,
            longitude,
          }));
          setLocationError(`State "${result.state}" not found in the list. Please select manually.`);
        }

        setLocating(false);
      },
      (error) => {
        setLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Location access denied. Please enable location permissions.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("Location information unavailable.");
            break;
          case error.TIMEOUT:
            setLocationError("Location request timed out.");
            break;
          default:
            setLocationError("Could not get location.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitSuccess(false);
    setSubmitError(null);

    const validation = validateReportForm(formData);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      // If user manually entered a landmark but has no coordinates, try to geocode it
      let dataToSubmit = { ...formData };
      if (!dataToSubmit.latitude && !dataToSubmit.longitude && dataToSubmit.landmark.trim()) {
        const coords = await forwardGeocode(dataToSubmit.landmark);
        if (coords) {
          dataToSubmit = { ...dataToSubmit, latitude: coords.lat, longitude: coords.lon };
        }
      }

      // Resolve final coordinates: use geolocation/geocoded if in Malaysia,
      // otherwise fall back to district centroid
      if (dataToSubmit.state && dataToSubmit.district) {
        const resolved = resolveReportCoordinates(
          dataToSubmit.state,
          dataToSubmit.district,
          dataToSubmit.latitude,
          dataToSubmit.longitude
        );
        if (resolved) {
          dataToSubmit = {
            ...dataToSubmit,
            latitude: resolved.latitude,
            longitude: resolved.longitude,
          };
        }
      }

      const result = await onSubmit(dataToSubmit);
      if (result.success) {
        setSubmitSuccess(true);
        setFormData(initialFormData);
        setSelectedState("");
        setErrors({});
        setLocationError(null);
        setSubmitError(null);
        userHasTypedName.current = false;
      } else {
        setSubmitError(result.reason || result.error || t("report.error"));
      }
    } catch {
      setSubmitError(t("report.error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitSuccess && (
        <Alert className="border-green-200 bg-green-50 text-green-800">
          <CheckCircle2 className="size-4" />
          <span className="ml-2">{t("report.success")}</span>
        </Alert>
      )}

      {submitError && (
        <Alert className="border-red-200 bg-red-50 text-red-800">
          <span>{submitError}</span>
        </Alert>
      )}

      {/* Full Name */}
      <div className="space-y-1.5">
        <Label htmlFor="fullName">{t("report.fullName")} *</Label>
        <Input
          id="fullName"
          value={formData.fullName}
          onChange={(e) => handleFieldChange("fullName", e.target.value)}
          placeholder={t("report.fullNamePlaceholder")}
          aria-invalid={!!errors.fullName}
          className={errors.fullName ? "border-destructive" : ""}
        />
        {errors.fullName && (
          <p className="text-xs text-destructive">{errors.fullName}</p>
        )}
      </div>

      {/* Email (locked when authenticated) */}
      {isAuthenticated && user?.email && (
        <div className="space-y-1.5">
          <Label htmlFor="reportEmail">{t("alerts.email")}</Label>
          <Input
            id="reportEmail"
            type="email"
            value={user.email}
            readOnly
            disabled
          />
          <p className="text-xs text-muted-foreground">Email is linked to your Google account</p>
        </div>
      )}

      {/* Contact Number */}
      <div className="space-y-1.5">
        <Label htmlFor="contactNumber">{t("report.contactNumber")} *</Label>
        <Input
          id="contactNumber"
          value={formData.contactNumber}
          onChange={(e) => handleFieldChange("contactNumber", e.target.value)}
          placeholder={t("report.contactNumberPlaceholder")}
          aria-invalid={!!errors.contactNumber}
          className={errors.contactNumber ? "border-destructive" : ""}
        />
        {errors.contactNumber && (
          <p className="text-xs text-destructive">{errors.contactNumber}</p>
        )}
      </div>

      {/* Use My Location */}
      <div className="space-y-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={handleUseLocation}
          disabled={locating}
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MapPin className="h-4 w-4" />
          )}
          {locating ? "Detecting location..." : "Use my location"}
        </Button>
        {locationError && (
          <p className="text-xs text-amber-600">{locationError}</p>
        )}
      </div>

      {/* State */}
      <div className="space-y-1.5">
        <Label>{t("report.state")} *</Label>
        <Select value={selectedState} onValueChange={handleStateChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t("report.statePlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {states.map((state) => (
              <SelectItem key={state} value={state}>
                {state}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* District (cascading) */}
      <div className="space-y-1.5">
        <Label>{t("report.district")} *</Label>
        <Select
          value={formData.district}
          onValueChange={(val) => { if (val) handleFieldChange("district", val); }}
          disabled={!selectedState}
        >
          <SelectTrigger className={`w-full ${errors.district ? "border-destructive" : ""}`}>
            <SelectValue placeholder={t("report.districtPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {districts.map((district) => (
              <SelectItem key={district} value={district}>
                {district}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.district && (
          <p className="text-xs text-destructive">{errors.district}</p>
        )}
      </div>

      {/* Flood Severity */}
      <div className="space-y-1.5">
        <Label>{t("report.severity")} *</Label>
        <Select
          value={formData.severity}
          onValueChange={(val) => { if (val) handleFieldChange("severity", val); }}
        >
          <SelectTrigger className={`w-full ${errors.severity ? "border-destructive" : ""}`}>
            <SelectValue placeholder={t("report.severityPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {SEVERITY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.severity && (
          <p className="text-xs text-destructive">{errors.severity}</p>
        )}
      </div>

      {/* Landmark / Street Name */}
      <div className="space-y-1.5">
        <Label htmlFor="landmark">{t("report.landmark")}</Label>
        <Input
          id="landmark"
          value={formData.landmark}
          onChange={(e) => handleFieldChange("landmark", e.target.value)}
          placeholder={t("report.landmarkPlaceholder")}
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="description">{t("report.description")} *</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => handleFieldChange("description", e.target.value)}
          placeholder={t("report.descriptionPlaceholder")}
          rows={4}
        />
        {errors.description && (
          <p className="text-xs text-destructive">{errors.description}</p>
        )}
      </div>

      {/* Camera Capture */}
      <CameraCapture
        value={formData.image}
        onChange={handleImageChange}
        maxSizeMB={4}
      />

      {/* Submit Button */}
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? t("report.submitting") : t("report.submit")}
      </Button>
    </form>
  );
}
