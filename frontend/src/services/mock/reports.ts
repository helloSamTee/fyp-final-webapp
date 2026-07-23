import type { CitizenReport, ReportFormData, ReportSeverity } from "@/lib/types";
import {
  simulateDelay,
  randomId,
  randomTimestamp,
  randomImageUrl,
  randomPhoneNumber,
  randomItem,
  randomBoolean,
} from "./helpers";

const FULL_NAMES = [
  "Ahmad bin Ismail",
  "Siti Aminah binti Yusof",
  "Muhammad Hafiz bin Razak",
  "Nurul Huda binti Abdullah",
  "Mohd Azlan bin Kamaruddin",
  "Fatimah binti Hassan",
  "Zulkifli bin Omar",
  "Noraini binti Mohd Noor",
  "Tan Ah Kow",
  "Lim Mei Fong",
  "Rajesh a/l Subramaniam",
  "Kavitha a/p Rajan",
  "Wong Chee Meng",
  "Amirul Hakim bin Zainal",
  "Nur Syafiqah binti Rosli",
  "Iskandar bin Jalil",
  "Haslinda binti Osman",
  "Mohd Rizal bin Hamid",
  "Salmah binti Ahmad",
  "Lee Wei Jie",
];

const DISTRICTS = [
  "Kuala Krai, Kelantan",
  "Temerloh, Pahang",
  "Hulu Langat, Selangor",
  "Shah Alam, Selangor",
  "Segamat, Johor",
  "Kota Bharu, Kelantan",
  "Kuantan, Pahang",
  "Pasir Mas, Kelantan",
  "Bentong, Pahang",
  "Gua Musang, Kelantan",
  "Jerantut, Pahang",
  "Mersing, Johor",
  "Dungun, Terengganu",
  "Kemaman, Terengganu",
  "Kota Tinggi, Johor",
];

const LANDMARKS = [
  "Near Masjid Jamek",
  "Behind SK Kuala Krai",
  "Opposite Pasar Besar",
  "Along Jalan Sultan Ismail",
  "Near Taman Tasik",
  "Behind Hospital Daerah",
  "Near Stesen Minyak Petronas",
  "Beside Sungai Kelantan bridge",
  "Near Balai Polis",
  "Opposite Dewan Komuniti",
  "Along Jalan Pantai",
  "Near Sekolah Menengah",
  "Behind Kompleks Sukan",
  "Near Pasar Malam area",
  "Along Lorong Haji Taib",
];

const DESCRIPTIONS = [
  "Water level has risen to knee height on the main road. Several cars stranded.",
  "Flood water entering houses in the low-lying area. Families need immediate assistance.",
  "Road completely submerged. No vehicle can pass through. Pedestrians wading through water.",
  "River has overflowed its banks. Water spreading rapidly towards residential area.",
  "Flash flood hit suddenly after heavy rain. Debris blocking drainage system.",
  "Water receding slowly but mud and debris everywhere. Cleanup assistance needed.",
  "Multiple families trapped on upper floors. Boat rescue required urgently.",
  "Electricity supply cut off due to flooding. Area in darkness since last night.",
  "Landslide blocking access road. Residents cut off from main town.",
  "Sewage overflow mixing with flood water. Health hazard for residents.",
  "Children's playground and school compound fully submerged. School closed indefinitely.",
  "Flood water contaminated. Residents need clean drinking water supply.",
  "Elderly residents unable to evacuate on their own. Need transportation assistance.",
  "Livestock swept away by strong current. Farmers suffering heavy losses.",
  "Bridge structure damaged by flood force. Unsafe for crossing.",
  "Evacuation center running low on food supplies. More donations needed.",
  "Water pump station overwhelmed. Drainage not functioning properly.",
  "Ground floor shops completely flooded. Business owners counting losses.",
];

function generateCitizenReports(count: number): CitizenReport[] {
  const reports: CitizenReport[] = [];

  for (let i = 0; i < count; i++) {
    const hasImage = randomBoolean(0.6);
    reports.push({
      id: randomId(),
      fullName: randomItem(FULL_NAMES),
      contactNumber: randomPhoneNumber(),
      district: randomItem(DISTRICTS),
      severity: randomItem<ReportSeverity>(["minor", "moderate", "severe"]),
      landmark: randomItem(LANDMARKS),
      description: randomItem(DESCRIPTIONS),
      ...(hasImage ? { imageUrl: randomImageUrl(800, 600) } : {}),
      timestamp: randomTimestamp(
        new Date(Date.now() - 48 * 60 * 60 * 1000), // last 48 hours
        new Date()
      ),
      verified: randomBoolean(0.7),
    });
  }

  // Sort by timestamp descending (most recent first)
  reports.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return reports;
}

/**
 * Returns mock verified citizen flood reports.
 * Reports are sorted by timestamp descending (most recent first).
 */
export async function getCitizenReports(): Promise<CitizenReport[]> {
  await simulateDelay();
  return generateCitizenReports(18);
}

/**
 * Simulates submitting a citizen flood report.
 * Always returns success after a simulated delay.
 */
export async function submitReport(
  _data: ReportFormData
): Promise<{ success: boolean }> {
  await simulateDelay(500, 1500);
  return { success: true };
}
