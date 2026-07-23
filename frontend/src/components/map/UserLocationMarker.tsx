import { useEffect, useState } from "react";
import { CircleMarker, Popup, useMap } from "react-leaflet";
import { useI18n } from "@/hooks/useI18n";

interface UserPosition {
  latitude: number;
  longitude: number;
}

/**
 * UserLocationMarker uses the browser Geolocation API to display
 * the user's current GPS position on the map with a distinct blue
 * pulsing circle marker.
 *
 * If geolocation permission is denied or unavailable, the component
 * renders nothing gracefully.
 */
export function UserLocationMarker() {
  const { t } = useI18n();
  const map = useMap();
  const [position, setPosition] = useState<UserPosition | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const newPosition: UserPosition = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setPosition(newPosition);
      },
      () => {
        // Permission denied or error - gracefully do nothing
        setPosition(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [map]);

  if (!position) {
    return null;
  }

  return (
    <>
      {/* Outer pulsing ring for visibility */}
      <CircleMarker
        center={[position.latitude, position.longitude]}
        radius={20}
        pathOptions={{
          color: "#3b82f6",
          fillColor: "#93c5fd",
          fillOpacity: 0.2,
          weight: 1,
        }}
      />
      {/* Inner solid marker */}
      <CircleMarker
        center={[position.latitude, position.longitude]}
        radius={8}
        pathOptions={{
          color: "#ffffff",
          fillColor: "#3b82f6",
          fillOpacity: 0.9,
          weight: 2,
        }}
      >
        <Popup>
          <p className="text-sm font-medium">{t("map.userLocation")}</p>
        </Popup>
      </CircleMarker>
    </>
  );
}
