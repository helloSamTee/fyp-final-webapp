import { useState, useCallback, useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { useFloodData } from "@/hooks/useFloodData";
import { useMapLayers } from "@/hooks/useMapLayers";
import { useHourlyStats } from "@/hooks/useHourlyStats";
import { usePublicPosts } from "@/hooks/usePublicPosts";
import { useIsMobile } from "@/hooks/use-mobile";
import { MapView } from "./MapView";
import { DistrictMarker } from "./DistrictMarker";
import { DistrictHourlyStats } from "./DistrictHourlyStats";
import { RegionalStatusSidebar } from "./RegionalStatusSidebar";
import { MapLayerControls } from "./MapLayerControls";
import { SocialFeedPanel } from "./SocialFeedPanel";
import { CameraViews } from "./CameraViews";
import { UserLocationMarker } from "./UserLocationMarker";
import { FloodAlertBanner } from "./FloodAlertBanner";
import type { District } from "@/lib/types";

/**
 * Internal component that pans/zooms the map to a selected district.
 * Must be rendered inside a MapContainer to access useMap().
 */
function FlyToDistrict({ district }: { district: District | null }) {
  const map = useMap();

  useEffect(() => {
    if (district) {
      map.flyTo([district.latitude, district.longitude], 10, {
        duration: 1,
      });
    }
  }, [district, map]);

  return null;
}

/**
 * Invalidates map size when the container dimensions change (e.g., panel collapse/expand).
 */
function MapResizeHandler({ trigger }: { trigger: boolean }) {
  const map = useMap();

  useEffect(() => {
    // Small delay to let the CSS transition finish before recalculating
    const timeout = setTimeout(() => {
      map.invalidateSize();
    }, 350);
    return () => clearTimeout(timeout);
  }, [trigger, map]);

  return null;
}

/**
 * FloodMap is the main map page component that composes:
 * - RegionalStatusSidebar (left)
 * - MapView with DistrictMarkers, MLPredictionOverlay, CameraViews, UserLocationMarker (center)
 * - MapLayerControls (overlay on map)
 * - SocialFeedPanel (right)
 * - DistrictHourlyStats (below map, when district is selected)
 *
 * Uses FloodDataContext for district data and MapLayerContext for layer toggles.
 */
export function FloodMap() {
  const { districts } = useFloodData();
  const { layers, onToggle } = useMapLayers();
  const { data: hourlyStats, fetchedAt: hourlyFetchedAt, loading: hourlyLoading, error: hourlyError } = useHourlyStats();
  const isMobile = useIsMobile();

  // Fetch public posts for the past 3 hours (both social media and user reports)
  // Auto-refresh every 60 seconds, with built-in caching
  const {
    rawPosts,
    userReportFeeds: cameras,
  } = usePublicPosts({
    hour: 3,
    refreshInterval: 60_000,
  });

  // Raw social media posts for the rich sidebar panel
  const rawSocialPosts = rawPosts.filter((p) => p.source === "social_media");

  const [socialCollapsed, setSocialCollapsed] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  const handleDistrictSelect = useCallback((district: District) => {
    setSelectedDistrict(district);
  }, []);

  // Auto-scroll to the hourly stats section on mobile when a district is selected
  useEffect(() => {
    if (selectedDistrict && isMobile && statsRef.current) {
      // Small delay to let the DOM render the stats section
      const timeout = setTimeout(() => {
        statsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [selectedDistrict, isMobile]);

  const handleDistrictReset = useCallback(() => {
    setSelectedDistrict(null);
  }, []);

  const handleToggleSocial = useCallback(() => {
    setSocialCollapsed((prev) => !prev);
  }, []);

  // Filter social posts by selected district (match on district_id or district name)
  const filteredSocialPosts = selectedDistrict
    ? rawSocialPosts.filter((p) => {
        const matchById = p.district_id && p.district_id === selectedDistrict.id;
        const matchByName =
          p.district &&
          p.district.toLowerCase() === selectedDistrict.name.toLowerCase();
        return matchById || matchByName;
      })
    : rawSocialPosts;

  return (
    <div className="flex flex-col w-full px-6 sm:px-10 lg:px-16 pb-16">
      {/* Flood Alert Banner — Waze-style crowdsourced verification */}
      <div className="mb-3">
        <FloodAlertBanner />
      </div>

      {/* Map Section */}
      <div className="flex h-[calc(100vh-12rem)] min-h-[400px] w-full overflow-hidden">
        {/* Regional Status Sidebar - left side on desktop, bottom drawer on mobile */}
        {!isMobile && (
          <div className="w-72 flex-shrink-0 border-r border-border overflow-hidden">
            <RegionalStatusSidebar
              districts={districts}
              onDistrictSelect={handleDistrictSelect}
            />
          </div>
        )}

        {/* Main map area — fills remaining space between sidebars */}
        <div className="relative min-w-0 flex-1">
          <MapView className="h-full w-full z-0">
            {/* District markers */}
            {layers.floodMarkers &&
              districts.map((district) => (
                <DistrictMarker
                  key={district.id}
                  district={district}
                  onViewStats={handleDistrictSelect}
                />
              ))}

            {/* Camera markers on map (User Reports) */}
            {layers.cameras && <CameraViews cameras={cameras} />}

            {/* User location */}
            <UserLocationMarker />

            {/* Fly to selected district */}
            <FlyToDistrict district={selectedDistrict} />

            {/* Resize map when panels collapse/expand */}
            <MapResizeHandler trigger={socialCollapsed} />
          </MapView>

          {/* Map Layer Controls overlay */}
          <MapLayerControls layers={layers} onToggle={onToggle} />
        </div>

        {/* Social Feed Panel - right side on desktop, bottom drawer on mobile */}
        <SocialFeedPanel
          posts={filteredSocialPosts}
          isCollapsed={socialCollapsed}
          onToggleCollapse={handleToggleSocial}
          selectedDistrictName={selectedDistrict?.name ?? null}
          onResetDistrict={handleDistrictReset}
        />

        {/* Mobile drawer trigger for Regional Status Sidebar */}
        {isMobile && (
          <RegionalStatusSidebar
            districts={districts}
            onDistrictSelect={handleDistrictSelect}
          />
        )}
      </div>

      {/* District Hourly Statistics - Below the map */}
      {selectedDistrict && (
        <div ref={statsRef} className="border-t border-border">
          <DistrictHourlyStats
            district={selectedDistrict}
            statsData={hourlyStats}
            fetchedAt={hourlyFetchedAt}
            loading={hourlyLoading}
            error={hourlyError}
            onReset={handleDistrictReset}
          />
        </div>
      )}
    </div>
  );
}
