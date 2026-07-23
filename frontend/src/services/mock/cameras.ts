import type { CameraFeed } from "@/lib/types";
import { simulateDelay, randomId, randomTimestamp, randomImageUrl } from "./helpers";

interface CameraLocation {
  locationName: string;
  latitude: number;
  longitude: number;
}

/**
 * Real Malaysian flood-prone camera locations.
 * Coordinates approximate actual flood monitoring points.
 */
const CAMERA_LOCATIONS: CameraLocation[] = [
  { locationName: "Sungai Kelantan, Kuala Krai", latitude: 5.5308, longitude: 102.1994 },
  { locationName: "Sungai Pahang, Temerloh", latitude: 3.4477, longitude: 102.4176 },
  { locationName: "Taman Sri Muda, Shah Alam", latitude: 3.0833, longitude: 101.5333 },
  { locationName: "Sungai Golok, Rantau Panjang", latitude: 6.0333, longitude: 101.9833 },
  { locationName: "Jambatan Guillermard, Kuala Krai", latitude: 5.5267, longitude: 102.2000 },
  { locationName: "Sungai Dungun, Kampung Losong", latitude: 4.7500, longitude: 103.4167 },
  { locationName: "Sungai Segamat, Pekan Segamat", latitude: 2.5147, longitude: 102.8158 },
  { locationName: "Kuantan Waterfront, Pahang", latitude: 3.8077, longitude: 103.3260 },
  { locationName: "Sungai Galas, Dabong", latitude: 5.3833, longitude: 101.9500 },
  { locationName: "Bentong Town Center", latitude: 3.5225, longitude: 101.9081 },
  { locationName: "Sungai Terengganu, Kuala Terengganu", latitude: 5.3117, longitude: 103.1324 },
  { locationName: "Pasir Mas Bridge, Kelantan", latitude: 6.0500, longitude: 102.1333 },
  { locationName: "Sungai Johor, Kota Tinggi", latitude: 1.7381, longitude: 103.8999 },
  { locationName: "Kampung Manek Urai, Kelantan", latitude: 5.4833, longitude: 102.0500 },
];

function generateCameraFeeds(): CameraFeed[] {
  return CAMERA_LOCATIONS.map((loc) => ({
    id: randomId(),
    locationName: loc.locationName,
    latitude: loc.latitude,
    longitude: loc.longitude,
    imageUrl: randomImageUrl(640, 480),
    lastCaptured: randomTimestamp(
      new Date(Date.now() - 2 * 60 * 60 * 1000), // last 2 hours
      new Date()
    ),
  }));
}

/**
 * Returns mock camera feed metadata for flood-prone locations across Malaysia.
 * Each feed includes a placeholder image URL simulating a live camera capture.
 */
export async function getCameraFeeds(): Promise<CameraFeed[]> {
  await simulateDelay();
  return generateCameraFeeds();
}
