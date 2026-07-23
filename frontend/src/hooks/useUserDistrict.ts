import { useState, useEffect, useMemo } from "react";
import type { District } from "@/lib/types";

interface UserPosition {
  latitude: number;
  longitude: number;
}

/**
 * Computes the Haversine distance (km) between two lat/lng points.
 */
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Maximum distance (km) to consider a user "within" a district */
const MAX_DISTRICT_RADIUS_KM = 50;

interface UseUserDistrictResult {
  /** The closest district to the user's GPS position (within threshold) */
  userDistrict: District | null;
  /** User's raw GPS position */
  userPosition: UserPosition | null;
  /** Whether the geolocation is still being acquired */
  loading: boolean;
}

/**
 * Hook that resolves the user's GPS position into the nearest
 * district from the provided list. Returns null if geolocation
 * is unavailable, denied, or the user is too far from any district.
 */
export function useUserDistrict(districts: District[]): UseUserDistrictResult {
  const [userPosition, setUserPosition] = useState<UserPosition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLoading(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserPosition({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLoading(false);
      },
      () => {
        // Permission denied or unavailable
        setUserPosition(null);
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  const userDistrict = useMemo(() => {
    if (!userPosition || districts.length === 0) return null;

    let closest: District | null = null;
    let minDist = Infinity;

    for (const district of districts) {
      const dist = haversineDistance(
        userPosition.latitude,
        userPosition.longitude,
        district.latitude,
        district.longitude
      );
      if (dist < minDist) {
        minDist = dist;
        closest = district;
      }
    }

    // Only return a match if within threshold
    if (closest && minDist <= MAX_DISTRICT_RADIUS_KM) {
      return closest;
    }
    return null;
  }, [userPosition, districts]);

  return { userDistrict, userPosition, loading };
}
