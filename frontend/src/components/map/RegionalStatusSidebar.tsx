import { useState, useMemo } from "react";
import { Search, MapPin, List } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useI18n } from "@/hooks/useI18n";
import { useIsMobile } from "@/hooks/use-mobile";
import { filterDistrictsByName, filterDistrictsBySeverity } from "@/lib/utils";
import { SEVERITY_COLORS } from "@/lib/constants";
import type { District, SeverityLevel } from "@/lib/types";

interface RegionalStatusSidebarProps {
  districts: District[];
  onDistrictSelect: (district: District) => void;
}

type SeverityFilter = SeverityLevel | "all";

const FILTER_OPTIONS: { key: SeverityFilter; translationKey: string }[] = [
  { key: "all", translationKey: "sidebar.filterAll" },
  { key: "confirmed", translationKey: "sidebar.filterConfirmed" },
  { key: "alert", translationKey: "sidebar.filterAlert" },
  { key: "normal", translationKey: "sidebar.filterNormal" },
];

// --- Shared sidebar content ---
function SidebarContent({
  districts,
  onDistrictSelect,
}: RegionalStatusSidebarProps) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");

  const filteredDistricts = useMemo(() => {
    const byName = filterDistrictsByName(districts, searchQuery);
    return filterDistrictsBySeverity(byName, severityFilter);
  }, [districts, searchQuery, severityFilter]);

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Search Input */}
      <div className="border-b p-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t("sidebar.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-h-11 pl-8"
          />
        </div>
      </div>

      {/* Severity Filter Controls */}
      <div className="flex flex-wrap gap-1.5 border-b p-3">
        {FILTER_OPTIONS.map(({ key, translationKey }) => (
          <Button
            key={key}
            variant={severityFilter === key ? "default" : "outline"}
            size="xs"
            onClick={() => setSeverityFilter(key)}
            className={`min-h-9 min-w-9 ${
              severityFilter === key && key !== "all"
                ? `${SEVERITY_COLORS[key as SeverityLevel].bg} ${SEVERITY_COLORS[key as SeverityLevel].text} border-transparent hover:opacity-80`
                : ""
            }`}
          >
            {t(translationKey)}
          </Button>
        ))}
      </div>

      {/* District List */}
      <ScrollArea className="flex-1 overflow-hidden">
        <div className="divide-y">
          {filteredDistricts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
              <MapPin className="size-8 opacity-50" />
              <p className="text-sm">{t("sidebar.noResults")}</p>
            </div>
          ) : (
            filteredDistricts.map((district) => (
              <DistrictEntry
                key={district.id}
                district={district}
                onSelect={onDistrictSelect}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// --- Desktop sidebar ---
function DesktopSidebar({
  districts,
  onDistrictSelect,
}: RegionalStatusSidebarProps) {
  const { t } = useI18n();

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="border-b p-3">
        <h2 className="text-sm font-semibold text-foreground">
          {t("sidebar.title")}
        </h2>
      </div>

      <SidebarContent
        districts={districts}
        onDistrictSelect={onDistrictSelect}
      />
    </div>
  );
}

// --- Mobile drawer ---
function MobileSidebar({
  districts,
  onDistrictSelect,
}: RegionalStatusSidebarProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  const handleDistrictSelect = (district: District) => {
    onDistrictSelect(district);
    setOpen(false);
  };

  return (
    <Drawer open={open} onOpenChange={setOpen} direction="bottom">
      <DrawerTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="fixed bottom-20 left-4 z-50 min-h-11 min-w-11 gap-1.5 shadow-lg"
        >
          <List className="size-4" />
          <span>{t("sidebar.title")}</span>
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <List className="size-4 text-primary" />
            {t("sidebar.title")}
          </DrawerTitle>
        </DrawerHeader>
        <div className="max-h-[60vh] overflow-y-auto">
          <SidebarContent
            districts={districts}
            onDistrictSelect={handleDistrictSelect}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

// --- Main export ---
export function RegionalStatusSidebar({
  districts,
  onDistrictSelect,
}: RegionalStatusSidebarProps) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <MobileSidebar
        districts={districts}
        onDistrictSelect={onDistrictSelect}
      />
    );
  }

  return (
    <DesktopSidebar
      districts={districts}
      onDistrictSelect={onDistrictSelect}
    />
  );
}

// --- District Entry ---
interface DistrictEntryProps {
  district: District;
  onSelect: (district: District) => void;
}

function DistrictEntry({ district, onSelect }: DistrictEntryProps) {
  const colors = SEVERITY_COLORS[district.severity];

  return (
    <button
      type="button"
      onClick={() => onSelect(district)}
      className="flex w-full min-h-11 items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
    >
      {/* Severity Color Indicator */}
      <span
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: colors.hex }}
        aria-label={district.severity}
      />

      {/* District Info */}
      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-medium text-foreground">
          {district.name}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {district.state}
        </p>
      </div>

      {/* Severity Badge */}
      <Badge
        className={`${colors.bg} ${colors.text} text-[10px] capitalize`}
      >
        {district.severity}
      </Badge>
    </button>
  );
}
