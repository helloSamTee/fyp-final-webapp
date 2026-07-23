import type { SocialPost } from "@/lib/types";
import {
  simulateDelay,
  randomId,
  randomItem,
  randomTimestamp,
} from "./helpers";

const AUTHORS = [
  "Ahmad Razali",
  "Siti Nurhaliza",
  "Muhammad Hafiz",
  "Nurul Aisyah",
  "Mohd Faizal",
  "Fatimah Zahra",
  "Ismail Kamarul",
  "Aminah Yusof",
  "Zulkifli Rahman",
  "Noraini Binti Hassan",
  "Tan Wei Ming",
  "Lim Chee Keong",
  "Rajesh Kumar",
  "Priya Devi",
  "Wong Mei Ling",
];

const LOCATIONS = [
  "Kampung Baru, Kuala Lumpur",
  "Taman Sri Muda, Shah Alam",
  "Hulu Langat, Selangor",
  "Kuala Krai, Kelantan",
  "Temerloh, Pahang",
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
];

const CONTENT_TEMPLATES = [
  "Water level rising in Kampung Baru. Residents advised to evacuate immediately. #banjir",
  "Flash flood warning issued for Hulu Langat area. Stay safe everyone! 🌊",
  "Road closure at Jalan Kuala Krai due to severe flooding. Avoid the area.",
  "Sungai Kelantan has breached danger level at Kuala Krai station. Please be alert!",
  "Relief supplies needed at Taman Sri Muda evacuation center. Contact local JPAM.",
  "Water receding slowly in Temerloh. Cleanup operations beginning tomorrow.",
  "Heavy rainfall expected in east coast states for the next 48 hours. #monsoon",
  "Jalan Bentong-KL closed due to landslide triggered by continuous rain.",
  "Evacuation center at SK Pasir Mas now at full capacity. New center opening at Dewan Komuniti.",
  "River gauge at Sungai Pahang showing rapid rise. Residents downstream please prepare.",
  "Flood waters entering low-lying areas in Segamat. Multiple families displaced.",
  "MET Malaysia issues red alert for Kelantan and Terengganu. Expect heavy downpour.",
  "Volunteers needed at Pusat Pemindahan Gua Musang. Bring food and clean water.",
  "Update: 500 families evacuated from Kuantan flood zone. All safe at relief centers.",
  "Jambatan Guillermard in Kuala Krai submerged. No vehicle access until further notice.",
  "Water pump stations in Shah Alam operating at maximum capacity. Drainage ongoing.",
  "Sungai Dungun overflowing near Kampung Losong. Residents moving to higher ground.",
  "NADMA confirms 3 districts in Pahang now at danger level. Rescue teams deployed.",
  "Continuous rain since yesterday in Mersing. Coastal areas experiencing tidal flooding.",
  "Power outage reported in several areas of Kemaman due to flooding. TNB working on restoration.",
  "Drone footage shows extent of flooding in Jerantut. Heartbreaking scenes. #PrayForMalaysia",
  "Food bank collection point set up at Masjid Negeri Shah Alam for flood victims.",
  "Traffic advisory: Plus highway northbound slow from Seremban to Gombak due to heavy rain.",
  "Sungai Golok water level critical. Thai-Malaysia border areas on high alert.",
  "Community gotong-royong to clean up after floods in Taman Sri Muda. Unity in adversity! 💪",
];

const PLATFORMS: SocialPost["platform"][] = ["twitter", "facebook", "telegram"];

function generateMockPosts(count: number): SocialPost[] {
  const posts: SocialPost[] = [];

  for (let i = 0; i < count; i++) {
    const hasLocation = Math.random() > 0.3;
    posts.push({
      id: randomId(),
      author: randomItem(AUTHORS),
      content: randomItem(CONTENT_TEMPLATES),
      timestamp: randomTimestamp(),
      platform: randomItem(PLATFORMS),
      ...(hasLocation ? { location: randomItem(LOCATIONS) } : {}),
    });
  }

  // Sort by timestamp descending (most recent first)
  posts.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return posts;
}

/**
 * Returns mock social media posts about flooding.
 * Posts are sorted by timestamp descending (most recent first).
 */
export async function getSocialPosts(limit = 20): Promise<SocialPost[]> {
  await simulateDelay();
  return generateMockPosts(limit);
}
