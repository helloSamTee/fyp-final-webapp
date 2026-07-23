import { type ReactNode } from "react";
import { MapContainer, TileLayer, ZoomControl } from "react-leaflet";
import { LatLngBounds } from "leaflet";
import { MAP_CENTER, MAP_DEFAULT_ZOOM } from "@/lib/constants";
import "leaflet/dist/leaflet.css";

interface MapViewProps {
  children?: ReactNode;
  className?: string;
}

// Bounding box for Malaysia area — extended horizontally so popups on
// edge districts (Langkawi on the left, Sabah/Sarawak on the right) can
// render fully without being clipped by the viewport boundary.
const MALAYSIA_BOUNDS = new LatLngBounds(
  [-1.0, 95.0],   // Southwest corner (wider west)
  [9.0, 122.0]    // Northeast corner (wider east)
);

/**
 * MapView wraps react-leaflet's MapContainer centered on Malaysia
 * with the default zoom level. The map is constrained to the Malaysia
 * region so users cannot pan outside of it.
 */
export function MapView({ children, className }: MapViewProps) {
  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={MAP_DEFAULT_ZOOM}
      zoomControl={false}
      scrollWheelZoom={true}
      touchZoom={true}
      dragging={true}
      doubleClickZoom={true}
      maxBounds={MALAYSIA_BOUNDS}
      maxBoundsViscosity={0.8}
      minZoom={5}
      className={className ?? "h-full w-full"}
      style={{ minHeight: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="bottomright" />
      {children}
    </MapContainer>
  );
}
