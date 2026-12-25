import type { District } from "@/lib/types";
import { randomWeightedSeverity, randomTimestamp, simulateDelay } from "./helpers";

/**
 * Raw district data: [name, state, latitude, longitude]
 * Covers all 13 Malaysian states and 3 federal territories (~160 districts).
 */
const DISTRICT_DATA: [string, string, number, number][] = [
  // Johor (11 districts)
  ["Johor Bahru", "Johor", 1.5093345798671547,103.89413447947163],
  ["Batu Pahat", "Johor", 1.9049182630563133,103.00022216025133],
  ["Kluang", "Johor", 2.0626100595945536,103.38168720653783],
  ["Muar", "Johor", 2.121783250832299,102.75945900002293],
  ["Pontian", "Johor", 1.5149433942075328,103.47494630599476],
  ["Segamat", "Johor", .499118146456435,102.96851422756421],
  ["Kota Tinggi", "Johor", 1.6910104495024298,104.0731832223816],
  ["Mersing", "Johor", 2.3505138954303275,103.76867100410188],
  ["Kulai", "Johor", 1.655906870992837,103.57647478895146],
  ["Tangkak", "Johor", 2.2614605088981388,102.64841737330178],
  // ["Iskandar Puteri", "Johor", 1.4333, 103.6333],

  // Kedah (12 districts)
  ["Kota Setar", "Kedah", 6.099032734056695,100.34562452989279],
  ["Kuala Muda", "Kedah", 5.702907387404345,100.50241462434829],
  ["Kubang Pasu", "Kedah", 6.359134341767685,100.39013974792014],
  ["Langkawi", "Kedah", 6.367835988515438,99.77598252351461],
  ["Padang Terap", "Kedah", 6.239375644930947,100.68759780283229],
  ["Sik", "Kedah", 5.992029736469902,100.80969259506948],
  ["Baling", "Kedah", 5.725528366919445,100.93139541733527],
  ["Bandar Baharu", "Kedah", 5.210867787653119,100.6072699905565],
  ["Yan", "Kedah", 5.846715191316201,100.41481333981322],
  ["Kulim", "Kedah", 5.403422427634144,100.6653984477349],
  ["Pokok Sena", "Kedah", 6.171103480974644,100.51218409436393],
  ["Pendang", "Kedah", 5.988698044819144,100.55282348684294],

  // Kelantan (11 districts)
  ["Kota Bharu", "Kelantan", 6.044818074653698,102.26800529593284],
  ["Pasir Mas", "Kelantan", 6.01786662487847,102.06653928082999],
  ["Tumpat", "Kelantan", 6.165106260961222,102.16664771699499],
  ["Pasir Putih", "Kelantan", 5.838162100851013,102.40801116434594],
  ["Bachok", "Kelantan", 6.0230474446214775,102.37269251244346],
  ["Tanah Merah", "Kelantan", 5.726464412559665,102.04644759190194],
  ["Machang", "Kelantan", 5.767255277808314,102.2336131278633],
  ["Kuala Krai", "Kelantan", 5.425247250878021,102.17531299847342],
  ["Gua Musang", "Kelantan", 4.9749197835890255,101.97179248237512],
  ["Jeli", "Kelantan", 5.581017488698249,101.8180886888708],
  // ["Lojing", "Kelantan", 4.6667, 101.5833],

  // Melaka (4 districts)
  ["Melaka Tengah", "Melaka", 2.2350030653882094,102.23049280049207],
  ["Alor Gajah", "Melaka", 2.382062075394715,102.16794815307483],
  ["Jasin", "Melaka", 2.3129091539934112,102.42658946793232],
  // ["Hang Tuah Jaya", "Melaka", 2.2500, 102.2833],

  // Negeri Sembilan (8 districts)
  ["Seremban", "Negeri Sembilan", 2.748120452438904,101.906969085076],
  ["Port Dickson", "Negeri Sembilan", 2.5472572237011684,101.86601110087918],
  ["Rembau", "Negeri Sembilan", 2.5672946705517647,102.0961488256901],
  ["Jelebu", "Negeri Sembilan", 3.055235414766402,102.1460032400253],
  ["Kuala Pilah", "Negeri Sembilan", 2.722620264065343,102.20408970857389],
  ["Tampin", "Negeri Sembilan", 2.5519746243378085,102.47153920837755],
  ["Jempol", "Negeri Sembilan", 2.8723355352974993,102.48662437721418],
  // ["Nilai", "Negeri Sembilan", 2.8167, 101.8000],

  // Pahang (12 districts)
  ["Kuantan", "Pahang", 3.8986318900893755,103.02571254474762],
  ["Temerloh", "Pahang", 3.6124943039274724,102.25150425544727],
  ["Bentong", "Pahang", 3.4118601176492995,101.94477653474473],
  ["Raub", "Pahang", 3.8323666307647333,101.85294552018033],
  ["Jerantut", "Pahang", 4.259421633870368,102.59203587169046],
  ["Lipis", "Pahang", 4.340858665863852,101.88632100991204],
  ["Cameron Highlands", "Pahang", 4.463467842848507,101.47381832533013],
  ["Pekan", "Pahang", 3.302931030396526,103.2500583354143],
  ["Rompin", "Pahang", 2.919456392660897,103.09493544642349],
  ["Maran", "Pahang", 3.6073976414142197,102.69905409254673],
  ["Bera", "Pahang", 3.127904650358181,102.5401835506328],
  // ["Kuala Lipis", "Pahang", 4.1833, 102.0500],

  // Perak (14 districts)
  // ["Ipoh", "Perak", 4.5975, 101.0901],
  // ["Taiping", "Perak", 4.8500, 100.7333],
  // ["Teluk Intan", "Perak", 4.0225, 101.0208],
  ["Kuala Kangsar", "Perak", 4.795721671706111,101.10907741703691],
  ["Manjung", "Perak", 4.278244739331686,100.73669451538491],
  ["Kinta", "Perak", 4.512621442036038,101.18106207706856],
  ["Larut Matang dan Selama", "Perak", 4.814798606863969,100.71492776069749],
  ["Hilir Perak", "Perak", 3.9441491283346686,100.97046195264699],
  ["Batang Padang", "Perak", 4.046863907410074,101.39325717363145],
  ["Hulu Perak", "Perak", 5.449907263241376,101.29385658466565],
  ["Perak Tengah", "Perak", 4.265785749450896,100.90397445078948],
  ["Kampar", "Perak", 5.251968052345265,100.83179015508914],
  ["Kerian", "Perak", 4.99449339964228,100.58132169617154], // geopackage
  // ["Bagan Datuk", "Perak", 3.7333, 100.9833],
  // ["Muallim", "Perak", 3.7833, 101.5167],

  // Perlis (2 districts — smallest state)
  ["Perlis", "Perlis", 6.4903417777760755,100.2641944401917],
  // ["Kangar", "Perlis", 6.4414, 100.1986],
  // ["Arau", "Perlis", 6.4300, 100.2700],

  // Pulau Pinang (6 districts)
  // ["George Town", "Pulau Pinang", 5.4141, 100.3288],
  ["Seberang Perai Utara", "Pulau Pinang", 5.484156173285908,100.45407069458258],
  ["Seberang Perai Tengah", "Pulau Pinang", 5.367989482293523,100.45086660540852],
  ["Seberang Perai Selatan", "Pulau Pinang", 5.214435097074192,100.4831831476268],
  ["Timur Laut", "Pulau Pinang", 5.406365868579945,100.29137976850087],
  ["Barat Daya", "Pulau Pinang", 5.367963922607795,100.22417170385816],

  // Sabah (25 districts)
  ["Kota Kinabalu", "Sabah", 5.997270703703065,116.18493800363757],
  ["Sandakan", "Sabah", 5.786156607399899,117.78326798779952],
  ["Tawau", "Sabah", 4.483464681862349,117.65832160647413],
  ["Lahad Datu", "Sabah", 5.012440582792683,117.96355095037201],
  ["Keningau", "Sabah", 5.242728154026493,116.26804845903617],
  ["Semporna", "Sabah", 4.490391275426324,118.37036990053261],
  ["Beaufort", "Sabah", 5.302308883930233,115.68146271338519],
  ["Papar", "Sabah", 5.610338657934652,115.99452354529555],
  ["Penampang", "Sabah", 5.821215500887813,116.22038747208673],
  ["Tuaran", "Sabah", 6.071325126921,116.33453272034518],
  ["Ranau", "Sabah", 5.89044742775028,116.6989075172873],
  ["Kota Belud", "Sabah", 6.338796960468925,116.48181090513937],
  ["Kudat", "Sabah", 7.231663097542898,117.17014566550473],
  ["Kinabatangan", "Sabah", 5.390605801415378,118.19187200561183],
  ["Beluran", "Sabah", 6.069166587033987,117.35600157667446],
  ["Tongod", "Sabah", 5.0640306191845905,117.0109837157667],
  ["Pitas", "Sabah", 6.7215968584998445,117.12167225650472],
  ["Kunak", "Sabah", 4.716069597353755,117.99708855556507],
  ["Nabawan", "Sabah", 4.699616770987032,116.50541722125618],
  // ["Telupid", "Sabah", 5.6167, 117.1167],
  ["Sipitang", "Sabah", 4.649688470706551,115.70805374424684],
  ["Kuala Penyu", "Sabah", 5.46264539583638,115.52283177379782],
  ["Putatan", "Sabah", 5.882538540818726,116.05858612849114],
  ["Tambunan", "Sabah", 5.687231355111856,116.42861445044758],
  ["Tenom", "Sabah", 4.888608473120758,115.95502735813885],
  ["Kota Marudu", "Sabah", 6.453407719964754,116.81582351848854], // geopackage

  // Sarawak (31 districts)
  ["Kuching", "Sarawak", 1.3810004158478213,110.34566219089932],
  ["Miri", "Sarawak", 3.9558700468776737,113.85357593092083],
  ["Sibu", "Sarawak", 2.2913214371880253,111.92866024995043],
  ["Bintulu", "Sarawak", 3.2087723082263526,113.48287833506288],
  ["Limbang", "Sarawak", 4.3572455507793775,115.069284737222],
  ["Sarikei", "Sarawak", 2.045388352802885,111.46134218050024],
  ["Sri Aman", "Sarawak", 1.2729070774345872,111.49530433464645],
  ["Kapit", "Sarawak", 1.9039342543807933,113.45035957760558],
  ["Samarahan", "Sarawak", 1.4205670521132767,110.47512894451721],
  ["Serian", "Sarawak", 1.1160830914932611,110.59910025442993],
  ["Mukah", "Sarawak", 2.817039081902425,112.30408950650214],
  ["Betong", "Sarawak", 1.53511392489616,111.38057918616968],
  ["Lundu", "Sarawak", 1.736837847287528,109.7708282139285],
  ["Bau", "Sarawak", 1.3848509911354268,110.11109177352303],
  ["Dalat", "Sarawak", 2.7004808350195484,111.99192911293842],
  ["Daro", "Sarawak", 2.396682081908937,111.52600124244094],
  ["Julau", "Sarawak", 1.8278846311152912,111.90785439126664],
  ["Kanowit", "Sarawak", 1.9473194597916503,112.22671447559604],
  ["Lawas", "Sarawak", 4.4638462613428045,115.43945415124695],
  ["Marudi", "Sarawak", 3.6359875674104827,114.7849047311617],
  ["Meradong", "Sarawak", 2.1257347198712204,111.69597468786212],
  ["Pakan", "Sarawak", 1.8011731349067581,111.61284131934627],
  ["Saratok", "Sarawak", 1.8544092427332661,111.2955733173647],
  ["Selangau", "Sarawak", 2.5096553352303377,112.36599972759073],
  ["Simunjan", "Sarawak", 1.2791887469506027,110.89508206692409],
  ["Song", "Sarawak", 1.8288557822761944,112.67436745014425],
  ["Tatau", "Sarawak", 2.6259296821928326,113.14534047799981],
  ["Belaga", "Sarawak", 2.4741453257164285,114.23839246289478],
  // ["Subis", "Sarawak", 4.2333, 113.7500],
  ["Tebedu", "Sarawak", 1.0167, 110.5167],
  ["Asajaya", "Sarawak", 1.560721079185612,110.60496462681209],
  ["Lubok Antu", "Sarawak", 1.2414520615026785,112.01436204182964], // geopackage  
  // ["Matu", "Sarawak", 2.653553868932245,111.68771512949091], // geopackage 


  // Selangor (11 districts)
  ["Petaling", "Selangor", 3.0959394868337133,101.53416334940711],
  ["Klang", "Selangor", 3.046564858220446,101.42557543549555],
  ["Hulu Langat", "Selangor", 3.0706245610077962,101.8548688127733],
  ["Gombak", "Selangor", 3.2733926199127903,101.66897765474005],
  ["Sepang", "Selangor", 2.801207646309949,101.71194436485338],
  ["Kuala Selangor", "Selangor", 3.3753910273249037,101.3126740291394],
  ["Sabak Bernam", "Selangor", 3.6718033808543433,101.10299176388847],
  ["Hulu Selangor", "Selangor", 3.5599865254884855,101.59992262041808],
  ["Kuala Langat", "Selangor", 2.8077672467965353,101.54462503268935],
  // ["Shah Alam", "Selangor", 3.0733, 101.5185],
  // ["Subang Jaya", "Selangor", 3.0565, 101.5851],

  // Terengganu (9 districts)
  ["Kuala Terengganu", "Terengganu", 5.351474309345265,103.02830637058177],
  ["Kemaman", "Terengganu", 4.242195410604404,103.18590856790837],
  ["Dungun", "Terengganu", 4.680170385769211,103.14847030161599],
  ["Marang", "Terengganu", 5.057887183246942,103.21732652250093],
  ["Hulu Terengganu", "Terengganu", 5.072686737910614,102.819526187354],
  ["Besut", "Terengganu", 5.590579370824472,102.50596009041404],
  ["Setiu", "Terengganu", 5.456245829683936,102.79118016717754],
  // ["Kuala Nerus", "Terengganu", 5.3500, 103.1000],
  // ["Ajil", "Terengganu", 5.1000, 103.0333],

  // W.P. Kuala Lumpur (1 district)
  ["Kuala Lumpur", "Wilayah Persekutuan Kuala Lumpur", 3.1312084446593436,101.67081021898407],

  // W.P. Putrajaya (1 district)
  ["Putrajaya", "Wilayah Persekutuan Putrajaya", 2.8941016767370353,101.68794346200488],

  // W.P. Labuan (1 district)
  ["Labuan", "Wilayah Persekutuan Labuan", 5.3161354920341495,115.21872070994773],
];


/**
 * Generate the full list of districts with severity and timestamps.
 * Uses weighted random severity (mostly normal/warning) and random timestamps.
 */
function generateDistricts(): District[] {
  return DISTRICT_DATA.map(([name, state, latitude, longitude]) => ({
    id: `${state.toUpperCase()}#${name.toUpperCase()}`,
    name,
    state,
    latitude,
    longitude,
    severity: randomWeightedSeverity(),
    lastUpdated: randomTimestamp(),
  }));
}

/** Cached district list — generated once on module load */
const districts: District[] = generateDistricts();

/**
 * Returns all districts with simulated async delay.
 */
export async function getDistricts(): Promise<District[]> {
  await simulateDelay();
  return districts;
}

/**
 * Returns a single district by ID, or undefined if not found.
 */
export async function getDistrictById(id: string): Promise<District | undefined> {
  await simulateDelay();
  return districts.find((d) => d.id === id);
}

/** Export the raw district list for use in other mock services */
export { districts };
