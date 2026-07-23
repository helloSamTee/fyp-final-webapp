import { useState, useMemo } from "react";
import { MapPin } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";
import type { District } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DistrictSelectorProps {
  districts: District[];
  selectedDistrictId: string | null;
  onSelect: (districtId: string | null) => void;
}

export function DistrictSelector({
  districts,
  selectedDistrictId,
  onSelect,
}: DistrictSelectorProps) {
  const { t } = useI18n();

  // Derive unique states from district data
  const states = useMemo(() => {
    const stateSet = new Set(districts.map((d) => d.state));
    return Array.from(stateSet).sort();
  }, [districts]);

  // Determine initial state from the currently selected district
  const selectedDistrict = districts.find((d) => d.id === selectedDistrictId);
  const [selectedState, setSelectedState] = useState<string>(
    selectedDistrict?.state ?? ""
  );

  // Filter districts by selected state
  const filteredDistricts = useMemo(() => {
    if (!selectedState) return [];
    return districts.filter((d) => d.state === selectedState).sort((a, b) => a.name.localeCompare(b.name));
  }, [districts, selectedState]);

  function handleStateChange(state: string | null) {
    if (!state) return;
    setSelectedState(state);
    // Clear district selection when state changes
    onSelect(null);
  }

  function handleDistrictChange(districtId: string | null) {
    if (districtId) onSelect(districtId);
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <MapPin className="size-4 text-muted-foreground hidden sm:block" />

      {/* State dropdown */}
      <Select value={selectedState || undefined} onValueChange={handleStateChange}>
        <SelectTrigger className="w-[300px]">
          <SelectValue placeholder={t("report.state")} />
        </SelectTrigger>
        <SelectContent>
          {states.map((state) => (
            <SelectItem key={state} value={state}>
              {state}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* District dropdown - enabled only when state is selected */}
      <Select
        value={selectedDistrictId ?? undefined}
        onValueChange={handleDistrictChange}
        disabled={!selectedState}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder={t("dashboard.selectDistrict")}>
            {selectedDistrict ? selectedDistrict.name : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {filteredDistricts.map((district) => (
            <SelectItem key={district.id} value={district.id}>
              {district.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
