/**
 * District centroid coordinates lookup.
 * This data is bundled into the app at build time, so it works
 * regardless of hosting (S3, CloudFront, etc.) with no API call needed.
 *
 * Key format: "STATE_UPPER#DISTRICT_UPPER" → { latitude, longitude }
 * Matches the district_id format used elsewhere in the app.
 */

export interface DistrictCoordinate {
  latitude: number;
  longitude: number;
}

/**
 * Malaysia geographic bounding box.
 * Used to validate if a coordinate is within Malaysia.
 */
export const MALAYSIA_BOUNDS = {
  minLat: 0.8,
  maxLat: 7.5,
  minLon: 99.5,
  maxLon: 119.3,
};

/**
 * Returns true if the coordinate is within Malaysia's geographic bounds.
 */
export function isInMalaysia(lat: number, lon: number): boolean {
  return (
    lat >= MALAYSIA_BOUNDS.minLat &&
    lat <= MALAYSIA_BOUNDS.maxLat &&
    lon >= MALAYSIA_BOUNDS.minLon &&
    lon <= MALAYSIA_BOUNDS.maxLon
  );
}

/**
 * District centroid data from malaysia_districts_coordinates_elevations.csv.
 * Keyed by "STATE#DISTRICT" (both uppercase).
 */
const DISTRICT_CENTROIDS: Record<string, DistrictCoordinate> = {
  "JOHOR#BATU PAHAT": { latitude: 1.9049, longitude: 103.0002 },
  "JOHOR#JOHOR BAHRU": { latitude: 1.5093, longitude: 103.8941 },
  "JOHOR#KLUANG": { latitude: 2.0626, longitude: 103.3817 },
  "JOHOR#KOTA TINGGI": { latitude: 1.6910, longitude: 104.0732 },
  "JOHOR#KULAI": { latitude: 1.6559, longitude: 103.5765 },
  "JOHOR#TANGKAK": { latitude: 2.2615, longitude: 102.6484 },
  "JOHOR#MERSING": { latitude: 2.3505, longitude: 103.7687 },
  "JOHOR#MUAR": { latitude: 2.1218, longitude: 102.7595 },
  "JOHOR#PONTIAN": { latitude: 1.5149, longitude: 103.4749 },
  "JOHOR#SEGAMAT": { latitude: 2.4991, longitude: 102.9685 },
  "KEDAH#BALING": { latitude: 5.7255, longitude: 100.9314 },
  "KEDAH#BANDAR BAHARU": { latitude: 5.2109, longitude: 100.6073 },
  "KEDAH#KOTA SETAR": { latitude: 6.0990, longitude: 100.3456 },
  "KEDAH#KUALA MUDA": { latitude: 5.7029, longitude: 100.5024 },
  "KEDAH#KUBANG PASU": { latitude: 6.3591, longitude: 100.3901 },
  "KEDAH#KULIM": { latitude: 5.4034, longitude: 100.6654 },
  "KEDAH#LANGKAWI": { latitude: 6.3678, longitude: 99.7760 },
  "KEDAH#PADANG TERAP": { latitude: 6.2394, longitude: 100.6876 },
  "KEDAH#PENDANG": { latitude: 5.9887, longitude: 100.5528 },
  "KEDAH#POKOK SENA": { latitude: 6.1711, longitude: 100.5122 },
  "KEDAH#SIK": { latitude: 5.9920, longitude: 100.8097 },
  "KEDAH#YAN": { latitude: 5.8467, longitude: 100.4148 },
  "KELANTAN#BACHOK": { latitude: 6.0230, longitude: 102.3727 },
  "KELANTAN#GUA MUSANG": { latitude: 4.9749, longitude: 101.9718 },
  "KELANTAN#JELI": { latitude: 5.5810, longitude: 101.8181 },
  "KELANTAN#KOTA BHARU": { latitude: 6.0448, longitude: 102.2680 },
  "KELANTAN#KUALA KRAI": { latitude: 5.4252, longitude: 102.1753 },
  "KELANTAN#MACHANG": { latitude: 5.7673, longitude: 102.2336 },
  "KELANTAN#PASIR MAS": { latitude: 6.0179, longitude: 102.0665 },
  "KELANTAN#PASIR PUTIH": { latitude: 5.8382, longitude: 102.4080 },
  "KELANTAN#TANAH MERAH": { latitude: 5.7265, longitude: 102.0464 },
  "KELANTAN#TUMPAT": { latitude: 6.1651, longitude: 102.1666 },
  "WILAYAH PERSEKUTUAN KUALA LUMPUR#KUALA LUMPUR": { latitude: 3.1312, longitude: 101.6708 },
  "WILAYAH PERSEKUTUAN LABUAN#LABUAN": { latitude: 5.3161, longitude: 115.2187 },
  "MELAKA#ALOR GAJAH": { latitude: 2.3821, longitude: 102.1679 },
  "MELAKA#JASIN": { latitude: 2.3129, longitude: 102.4266 },
  "MELAKA#MELAKA TENGAH": { latitude: 2.2350, longitude: 102.2305 },
  "NEGERI SEMBILAN#JELEBU": { latitude: 3.0552, longitude: 102.1460 },
  "NEGERI SEMBILAN#JEMPOL": { latitude: 2.8723, longitude: 102.4866 },
  "NEGERI SEMBILAN#KUALA PILAH": { latitude: 2.7226, longitude: 102.2041 },
  "NEGERI SEMBILAN#PORT DICKSON": { latitude: 2.5473, longitude: 101.8660 },
  "NEGERI SEMBILAN#REMBAU": { latitude: 2.5673, longitude: 102.0961 },
  "NEGERI SEMBILAN#SEREMBAN": { latitude: 2.7481, longitude: 101.9070 },
  "NEGERI SEMBILAN#TAMPIN": { latitude: 2.5520, longitude: 102.4715 },
  "PAHANG#BENTONG": { latitude: 3.4119, longitude: 101.9448 },
  "PAHANG#BERA": { latitude: 3.1279, longitude: 102.5402 },
  "PAHANG#CAMERON HIGHLANDS": { latitude: 4.4635, longitude: 101.4738 },
  "PAHANG#JERANTUT": { latitude: 4.2594, longitude: 102.5920 },
  "PAHANG#KUANTAN": { latitude: 3.8986, longitude: 103.0257 },
  "PAHANG#LIPIS": { latitude: 4.3409, longitude: 101.8863 },
  "PAHANG#MARAN": { latitude: 3.6074, longitude: 102.6991 },
  "PAHANG#PEKAN": { latitude: 3.3029, longitude: 103.2501 },
  "PAHANG#RAUB": { latitude: 3.8324, longitude: 101.8529 },
  "PAHANG#ROMPIN": { latitude: 2.9195, longitude: 103.0949 },
  "PAHANG#TEMERLOH": { latitude: 3.6125, longitude: 102.2515 },
  "PERAK#BATANG PADANG": { latitude: 4.0469, longitude: 101.3933 },
  "PERAK#HILIR PERAK": { latitude: 3.9441, longitude: 100.9705 },
  "PERAK#HULU PERAK": { latitude: 5.4499, longitude: 101.2939 },
  "PERAK#KAMPAR": { latitude: 5.2520, longitude: 100.8318 },
  "PERAK#KERIAN": { latitude: 4.9945, longitude: 100.5813 },
  "PERAK#KINTA": { latitude: 4.5126, longitude: 101.1811 },
  "PERAK#KUALA KANGSAR": { latitude: 4.7957, longitude: 101.1091 },
  "PERAK#LARUT MATANG DAN SELAMA": { latitude: 4.8148, longitude: 100.7149 },
  "PERAK#MANJUNG": { latitude: 4.2782, longitude: 100.7367 },
  "PERAK#PERAK TENGAH": { latitude: 4.2658, longitude: 100.9040 },
  "PERLIS#PERLIS": { latitude: 6.4903, longitude: 100.2642 },
  "PULAU PINANG#BARAT DAYA": { latitude: 5.3680, longitude: 100.2242 },
  "PULAU PINANG#SEBERANG PERAI SELATAN": { latitude: 5.2144, longitude: 100.4832 },
  "PULAU PINANG#SEBERANG PERAI TENGAH": { latitude: 5.3680, longitude: 100.4509 },
  "PULAU PINANG#SEBERANG PERAI UTARA": { latitude: 5.4842, longitude: 100.4541 },
  "PULAU PINANG#TIMUR LAUT": { latitude: 5.4064, longitude: 100.2914 },
  "WILAYAH PERSEKUTUAN PUTRAJAYA#PUTRAJAYA": { latitude: 2.8941, longitude: 101.6879 },
  "SABAH#BEAUFORT": { latitude: 5.3023, longitude: 115.6815 },
  "SABAH#BELURAN": { latitude: 6.0692, longitude: 117.3560 },
  "SABAH#KENINGAU": { latitude: 5.2427, longitude: 116.2680 },
  "SABAH#KINABATANGAN": { latitude: 5.3906, longitude: 118.1919 },
  "SABAH#KOTA BELUD": { latitude: 6.3388, longitude: 116.4818 },
  "SABAH#KOTA KINABALU": { latitude: 5.9973, longitude: 116.1849 },
  "SABAH#KOTA MARUDU": { latitude: 6.4534, longitude: 116.8158 },
  "SABAH#KUALA PENYU": { latitude: 5.4626, longitude: 115.5228 },
  "SABAH#KUDAT": { latitude: 7.2317, longitude: 117.1701 },
  "SABAH#KUNAK": { latitude: 4.7161, longitude: 117.9971 },
  "SABAH#LAHAD DATU": { latitude: 5.0124, longitude: 117.9636 },
  "SABAH#NABAWAN": { latitude: 4.6996, longitude: 116.5054 },
  "SABAH#PAPAR": { latitude: 5.6103, longitude: 115.9945 },
  "SABAH#PENAMPANG": { latitude: 5.8212, longitude: 116.2204 },
  "SABAH#PITAS": { latitude: 6.7216, longitude: 117.1217 },
  "SABAH#PUTATAN": { latitude: 5.8825, longitude: 116.0586 },
  "SABAH#RANAU": { latitude: 5.8904, longitude: 116.6989 },
  "SABAH#SANDAKAN": { latitude: 5.7862, longitude: 117.7833 },
  "SABAH#SEMPORNA": { latitude: 4.4904, longitude: 118.3704 },
  "SABAH#SIPITANG": { latitude: 4.6497, longitude: 115.7081 },
  "SABAH#TAMBUNAN": { latitude: 5.6872, longitude: 116.4286 },
  "SABAH#TAWAU": { latitude: 4.4835, longitude: 117.6583 },
  "SABAH#TENOM": { latitude: 4.8886, longitude: 115.9550 },
  "SABAH#TONGOD": { latitude: 5.0640, longitude: 117.0110 },
  "SABAH#TUARAN": { latitude: 6.0713, longitude: 116.3345 },
  "SARAWAK#ASAJAYA": { latitude: 1.5607, longitude: 110.6050 },
  "SARAWAK#BAU": { latitude: 1.3849, longitude: 110.1111 },
  "SARAWAK#BELAGA": { latitude: 2.4741, longitude: 114.2384 },
  "SARAWAK#BETONG": { latitude: 1.5351, longitude: 111.3806 },
  "SARAWAK#BINTULU": { latitude: 3.2088, longitude: 113.4829 },
  "SARAWAK#DALAT": { latitude: 2.7005, longitude: 111.9919 },
  "SARAWAK#DARO": { latitude: 2.3967, longitude: 111.5260 },
  "SARAWAK#JULAU": { latitude: 1.8279, longitude: 111.9079 },
  "SARAWAK#KANOWIT": { latitude: 1.9473, longitude: 112.2267 },
  "SARAWAK#KAPIT": { latitude: 1.9039, longitude: 113.4504 },
  "SARAWAK#KUCHING": { latitude: 1.3810, longitude: 110.3457 },
  "SARAWAK#LAWAS": { latitude: 4.4638, longitude: 115.4395 },
  "SARAWAK#LIMBANG": { latitude: 4.3572, longitude: 115.0693 },
  "SARAWAK#LUBOK ANTU": { latitude: 1.2415, longitude: 112.0144 },
  "SARAWAK#LUNDU": { latitude: 1.7368, longitude: 109.7708 },
  "SARAWAK#MARUDI": { latitude: 3.6360, longitude: 114.7849 },
  // "SARAWAK#MATU": { latitude: 2.6536, longitude: 111.6877 },
  "SARAWAK#MERADONG": { latitude: 2.1257, longitude: 111.6960 },
  "SARAWAK#MIRI": { latitude: 3.9559, longitude: 113.8536 },
  "SARAWAK#MUKAH": { latitude: 2.8170, longitude: 112.3041 },
  "SARAWAK#PAKAN": { latitude: 1.8012, longitude: 111.6128 },
  "SARAWAK#SAMARAHAN": { latitude: 1.4206, longitude: 110.4751 },
  "SARAWAK#SARATOK": { latitude: 1.8544, longitude: 111.2956 },
  "SARAWAK#SARIKEI": { latitude: 2.0454, longitude: 111.4613 },
  "SARAWAK#SELANGAU": { latitude: 2.5097, longitude: 112.3660 },
  "SARAWAK#SERIAN": { latitude: 1.1161, longitude: 110.5991 },
  "SARAWAK#SIBU": { latitude: 2.2913, longitude: 111.9287 },
  "SARAWAK#SIMUNJAN": { latitude: 1.2792, longitude: 110.8951 },
  "SARAWAK#SONG": { latitude: 1.8289, longitude: 112.6744 },
  "SARAWAK#SRI AMAN": { latitude: 1.2729, longitude: 111.4953 },
  "SARAWAK#TATAU": { latitude: 2.6259, longitude: 113.1453 },
  "SELANGOR#GOMBAK": { latitude: 3.2734, longitude: 101.6690 },
  "SELANGOR#HULU LANGAT": { latitude: 3.0706, longitude: 101.8549 },
  "SELANGOR#HULU SELANGOR": { latitude: 3.5600, longitude: 101.5999 },
  "SELANGOR#KLANG": { latitude: 3.0466, longitude: 101.4256 },
  "SELANGOR#KUALA LANGAT": { latitude: 2.8078, longitude: 101.5446 },
  "SELANGOR#KUALA SELANGOR": { latitude: 3.3754, longitude: 101.3127 },
  "SELANGOR#PETALING": { latitude: 3.0959, longitude: 101.5342 },
  "SELANGOR#SABAK BERNAM": { latitude: 3.6718, longitude: 101.1030 },
  "SELANGOR#SEPANG": { latitude: 2.8012, longitude: 101.7119 },
  "TERENGGANU#BESUT": { latitude: 5.5906, longitude: 102.5060 },
  "TERENGGANU#DUNGUN": { latitude: 4.6802, longitude: 103.1485 },
  "TERENGGANU#HULU TERENGGANU": { latitude: 5.0727, longitude: 102.8195 },
  "TERENGGANU#KEMAMAN": { latitude: 4.2422, longitude: 103.1859 },
  "TERENGGANU#KUALA TERENGGANU": { latitude: 5.3515, longitude: 103.0283 },
  "TERENGGANU#MARANG": { latitude: 5.0579, longitude: 103.2173 },
  "TERENGGANU#SETIU": { latitude: 5.4562, longitude: 102.7912 },
};

/**
 * Look up the centroid coordinate for a given state and district.
 * Returns null if not found.
 */
export function getDistrictCentroid(state: string, district: string): DistrictCoordinate | null {
  const key = `${state.toUpperCase()}#${district.toUpperCase()}`;
  return DISTRICT_CENTROIDS[key] ?? null;
}

/**
 * Get coordinates for a report, using the following priority:
 * 1. Provided coordinates (if valid and in Malaysia)
 * 2. District centroid fallback
 * 3. null (no coordinates available)
 */
export function resolveReportCoordinates(
  state: string,
  district: string,
  latitude?: number,
  longitude?: number
): DistrictCoordinate | null {
  // If coordinates are provided and within Malaysia, use them
  if (latitude != null && longitude != null && isInMalaysia(latitude, longitude)) {
    return { latitude, longitude };
  }

  // Fallback to district centroid
  return getDistrictCentroid(state, district);
}
