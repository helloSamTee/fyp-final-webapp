import { useState } from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { Camera } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import type { CameraFeed } from "@/lib/types";
import { useI18n } from "@/hooks/useI18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface CameraViewsProps {
  cameras: CameraFeed[];
}

/**
 * Returns how many full hours ago a timestamp is from now.
 */
function getHoursAgo(timestamp: string): number {
  if (!timestamp) return 0;
  const postTime = new Date(timestamp).getTime();
  const now = Date.now();
  return Math.floor((now - postTime) / (1000 * 60 * 60));
}

/**
 * Creates a custom Leaflet divIcon with a camera icon for map markers.
 * Current-hour reports get a white bg with blue border, past reports get grey bg with grey border.
 */
function createCameraIcon(isPast: boolean): L.DivIcon {
  const bgColor = isPast ? "#e5e7eb" : "#ffffff"; // gray-200 vs white
  const borderColor = isPast ? "#9ca3af" : "#3b82f6"; // gray-400 vs blue-500
  const strokeColor = isPast ? "#6b7280" : "#3b82f6"; // gray-500 vs blue-500
  const opacity = isPast ? "0.7" : "1";

  const iconMarkup = renderToStaticMarkup(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "32px",
        height: "32px",
        backgroundColor: bgColor,
        borderRadius: "50%",
        border: `2px solid ${borderColor}`,
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        opacity,
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
        <circle cx="12" cy="13" r="3" />
      </svg>
    </div>
  );

  return L.divIcon({
    html: iconMarkup,
    className: "camera-marker-icon",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

const currentCameraIcon = createCameraIcon(false);
const pastCameraIcon = createCameraIcon(true);

/**
 * Formats an ISO date string to a human-readable local format.
 */
function formatTimestamp(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleString();
  } catch {
    return isoDate;
  }
}

/**
 * CameraViews component renders camera feed markers on the map.
 * Clicking a marker opens a popup with a thumbnail, and clicking
 * the thumbnail opens an enlarged modal view with the camera image.
 */
export function CameraViews({ cameras }: CameraViewsProps) {
  const { t } = useI18n();
  const [selectedCamera, setSelectedCamera] = useState<CameraFeed | null>(null);

  if (cameras.length === 0) {
    return null;
  }

  return (
    <>
      {cameras.map((camera) => {
        const hoursAgo = getHoursAgo(camera.lastCaptured);
        const isPast = hoursAgo >= 1;
        const icon = isPast ? pastCameraIcon : currentCameraIcon;

        return (
          <Marker
            key={camera.id}
            position={[camera.latitude, camera.longitude]}
            icon={icon}
          >
            <Popup className={isPast ? "past-report-popup" : ""}>
              <div
                className={`flex flex-col min-w-[200px] max-w-[280px] ${
                  isPast ? "" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm">{camera.locationName}</p>
                  {isPast && (
                    <span className="text-[10px] bg-gray-200 text-gray-600 rounded px-1.5 py-0.5 whitespace-nowrap">
                      {hoursAgo === 1 ? "1 hour ago" : `${hoursAgo} hours ago`}
                    </span>
                  )}
                </div>

                {/* Reporter info */}
                {camera.reporterName && (
                  <p className="text-xs text-muted-foreground">
                    Reported by: <span className="font-medium text-foreground">{camera.reporterName}</span>
                  </p>
                )}

                {/* Flood severity */}
                {camera.severity && (
                  <p className="text-xs">
                    Status: <span className={`font-medium capitalize ${
                      camera.severity === "confirmed" ? "text-red-600" :
                      camera.severity === "alert" ? "text-amber-600" :
                      "text-green-600"
                    }`}>{camera.severity}</span>
                  </p>
                )}

                {/* Description */}
                {camera.description && (
                  <p className="text-xs text-slate-700 line-clamp-3">
                    {camera.description}
                  </p>
                )}

                {camera.imageUrl ? (
                  <img
                    src={camera.imageUrl}
                    alt={camera.locationName}
                    className="w-full h-24 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => setSelectedCamera(camera)}
                  />
                ) : (
                  <div className="w-full h-16 flex items-center justify-center rounded bg-muted text-xs text-muted-foreground">
                    No image attached
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {t("camera.lastCaptured")}: {formatTimestamp(camera.lastCaptured)}
                </p>
                {camera.imageUrl && (
                  <button
                    className="text-xs text-blue-600 hover:underline text-left"
                    onClick={() => setSelectedCamera(camera)}
                  >
                    {t("camera.enlarge")}
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* Enlarged camera view modal */}
      <Dialog
        open={selectedCamera !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCamera(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              {selectedCamera?.locationName}
            </DialogTitle>
            <DialogDescription>
              {t("camera.lastCaptured")}: {selectedCamera ? formatTimestamp(selectedCamera.lastCaptured) : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedCamera && (
            <div className="mt-2">
              <img
                src={selectedCamera.imageUrl}
                alt={selectedCamera.locationName}
                className="w-full rounded-lg object-contain max-h-[60vh]"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
