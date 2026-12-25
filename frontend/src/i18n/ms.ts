import type { Translations } from "@/lib/types";

export const ms: Translations = {
  // Header
  "header.title": "BANJIR INTELLIGENCE",
  "header.subtitle": "Sistem Pemantauan Banjir Nasional",
  "header.lastSynced": "Kemas Kini Terakhir",
  "header.threatLevel": "Tahap Ancaman",
  "header.civicSensing": "Penderiaan Sivik",
  // "header.monsoonPhase": "Fasa Monsun",

  // Navigation
  "nav.map": "Peta Banjir",
  "nav.dashboard": "Papan Pemuka",
  "nav.report": "Laporan",
  "nav.alerts": "Amaran",
  "nav.chatbot": "Pembantu",

  // Status Cards
  "status.confirmed": "Banjir Disahkan",
  "status.alert": "Amaran",
  "status.normal": "Normal",

  // Status Info Popup
  "statusInfo.title": "Apakah maksud status banjir?",
  "statusInfo.description": "Daerah diklasifikasikan kepada tiga tahap status banjir",
  "statusInfo.normalDesc": "Tiada petunjuk banjir dikesan. Kedua-dua sumber rasmi dan laporan awam menunjukkan tiada tanda-tanda banjir.",
  "statusInfo.alertDesc": "Potensi banjir. Sama ada sumber rasmi (Google Flood Hub / ramalan model) atau sumber awam (media sosial / laporan pengguna) menunjukkan banjir.",
  "statusInfo.confirmedDesc": "Kedua-dua sumber rasmi dan awam menunjukkan banjir, ATAU status telah dinaik taraf daripada Amaran kerana berbilang pengguna mengesahkan kejadian banjir.",

  // Severity Levels
  "severity.normal": "Normal",
  "severity.alert": "Amaran",
  "severity.confirmed": "Disahkan",

  // Report Severity (user-perceived)
  "severity.minor": "Ringan",
  "severity.moderate": "Sederhana",
  "severity.severe": "Teruk",

  // Map Page
  "map.title": "Peta Banjir",
  "map.loading": "Memuatkan peta...",
  "map.layerControls": "Kawalan Lapisan",
  "map.floodMarkers": "Status Banjir",
  "map.mlPrediction": "Lapisan Ramalan ML",
  "map.cameras": "Laporan Pengguna",
  "map.socialHotspots": "Titik Panas Media Sosial",
  "map.userLocation": "Lokasi Saya",
  "map.locationPermission": "Aktifkan lokasi untuk menunjukkan kedudukan anda",
  "map.popupDistrict": "Daerah",
  "map.popupState": "Negeri",
  "map.popupSeverity": "Keterukan",
  "map.popupLastUpdated": "Kemas Kini Terakhir",
  "map.zoomIn": "Zum Masuk",
  "map.zoomOut": "Zum Keluar",

  // Regional Status Sidebar
  "sidebar.title": "Status Wilayah",
  "sidebar.search": "Cari daerah...",
  "sidebar.filterAll": "Semua",
  "sidebar.filterConfirmed": "Disahkan",
  "sidebar.filterAlert": "Amaran",
  "sidebar.filterNormal": "Normal",
  "sidebar.noResults": "Tiada daerah ditemui",

  // Social Feed Panel
  "social.title": "Suapan Media Sosial",
  "social.collapse": "Runtuhkan",
  "social.expand": "Kembangkan",
  "social.noPosts": "Tiada siaran terkini",
  "social.postedBy": "Dipos oleh",
  "social.platform": "Platform",
  "social.whyHelp.title": "Mengapa ini membantu?",
  "social.whyHelp.sources": "Siaran dikumpul daripada TikTok, X (Twitter), dan Google News menggunakan kata kunci berkaitan banjir untuk kawasan anda.",
  "social.whyHelp.verification": "Setiap siaran disemak secara automatik oleh model AI untuk mengesahkan sama ada ia menerangkan kejadian banjir sebenar dan mengekstrak lokasi yang mungkin.",
  "social.whyHelp.impact": "Siaran yang disahkan berfungsi sebagai isyarat yang menaikkan atau mengesahkan status banjir bersama data sensor rasmi.",

  // Camera Views
  "camera.title": "Suapan Kamera",
  "camera.lastCaptured": "Tangkapan Terakhir",
  "camera.enlarge": "Lihat Saiz Penuh",
  "camera.close": "Tutup",
  "camera.noFeeds": "Tiada suapan kamera tersedia",

  // ML Confidence / Threshold tooltip
  "mlInfo.title": "Bagaimana ML Confidence & Threshold dikira?",
  "mlInfo.confidence": "ML Confidence ialah skor (0-100%) yang dihasilkan oleh model pembelajaran mesin berdasarkan bacaan sensor (PRABN) dan modelled (Open-Meteo) untuk menganggar kemungkinan banjir semasa.",
  "mlInfo.threshold": "Threshold ialah skor keyakinan minimum yang diperlukan sebelum sistem mengeluarkan amaran untuk daerah tersebut.",
  "mlInfo.impact": "Apabila Confidence melebihi Threshold, daerah bertukar dari Normal → Amaran. Jika laporan awam atau Google Flood Hub turut mengesahkan banjir, status dinaik taraf kepada Banjir Disahkan.",

  // Dashboard Page
  "dashboard.title": "Papan Pemuka Analitik Nasional",
  "dashboard.selectDistrict": "Pilih Daerah",
  "dashboard.timePeriod": "Tempoh Masa",
  "dashboard.period24h": "1 Hari",
  "dashboard.period7d": "1 Minggu",
  "dashboard.period30d": "1 Bulan",
  "dashboard.govSensor": "Data Sensor Kerajaan (Setiap Jam)",
  "dashboard.govSensorDesc": "Bacaan paras air dan hujan daripada sensor kerajaan",
  "dashboard.openMeteo": "Cuaca Open-Meteo (Setiap Jam)",
  "dashboard.openMeteoDesc": "Ramalan hujan simulasi dan suhu",
  "dashboard.waterLevel": "Paras Air (m)",
  "dashboard.rainfall": "Hujan (mm/jam)",
  "dashboard.discharge": "Pelepasan (m³/s)",
  "dashboard.precipitation": "Hujan (mm)",
  "dashboard.temperature": "Suhu (°C)",
  "dashboard.noData": "Tiada data tersedia untuk tempoh dipilih",
  "dashboard.loading": "Memuatkan data sensor...",

  // Telemetry Compiler
  "telemetry.title": "Telemetri Perlindungan Awam",
  "telemetry.selectTopic": "Pilih Topik Laporan",
  "telemetry.rainfallIntensity": "Keamatan Hujan",
  "telemetry.riverLevels": "Paras Sungai",
  "telemetry.evacuationCenters": "Pusat Pemindahan",
  "telemetry.affectedPopulation": "Penduduk Terjejas",
  "telemetry.summary": "Ringkasan",
  "telemetry.noData": "Tiada data telemetri tersedia",

  // Hydrological Hub
  "hydro.title": "Hab Hidrologi",
  "hydro.environmentalParams": "Parameter Persekitaran",
  "hydro.precipitationTrends": "Trend Hujan",
  "hydro.riverBasinGauges": "Tolok Lembangan Sungai",
  "hydro.temperature": "Suhu",
  "hydro.humidity": "Kelembapan",
  "hydro.windSpeed": "Kelajuan Angin",
  "hydro.windDirection": "Arah Angin",
  "hydro.currentLevel": "Paras Semasa",
  "hydro.normalLevel": "Paras Normal",
  "hydro.alertLevel": "Paras Waspada",
  "hydro.warningLevel": "Paras Amaran",
  "hydro.dangerLevel": "Paras Bahaya",

  // Risk Scale Guide
  "riskScale.title": "Skala Risiko Hidrologi Nasional",
  "riskScale.level": "Tahap",
  "riskScale.description": "Penerangan",
  "riskScale.actions": "Tindakan Disyorkan",
  "riskScale.normalDesc": "Paras air dalam had selamat. Tiada banjir dijangka.",
  "riskScale.normalActions": "Tiada tindakan diperlukan. Teruskan aktiviti biasa.",
  "riskScale.alertDesc": "Paras air meningkat. Potensi banjir di kawasan rendah.",
  "riskScale.alertActions": "Pantau kemas kini. Sediakan bekalan kecemasan.",
  "riskScale.confirmedDesc": "Banjir disahkan berlaku. Pindah jika diarahkan.",
  "riskScale.confirmedActions": "Ikut arahan pemindahan. Bergerak ke kawasan tinggi.",

  // Report Page
  "report.title": "Laporan Banjir",
  "report.subtitle": "Hantar laporan banjir warganegara untuk membantu pihak berkuasa bertindak",
  "report.fullName": "Nama Penuh",
  "report.fullNamePlaceholder": "Masukkan nama penuh anda",
  "report.contactNumber": "Nombor Telefon",
  "report.contactNumberPlaceholder": "Masukkan nombor telefon anda",
  "report.state": "Negeri",
  "report.statePlaceholder": "Pilih negeri",
  "report.district": "Daerah",
  "report.districtPlaceholder": "Pilih daerah",
  "report.severity": "Keterukan Banjir",
  "report.severityPlaceholder": "Pilih tahap keterukan",
  "report.landmark": "Mercu Tanda / Nama Jalan",
  "report.landmarkPlaceholder": "Masukkan mercu tanda atau nama jalan berhampiran",
  "report.description": "Penerangan",
  "report.descriptionPlaceholder": "Terangkan keadaan banjir",
  "report.capturePhoto": "Tangkap Gambar",
  "report.capturePhotoDesc": "Ambil gambar secara langsung menggunakan kamera peranti",
  "report.photoRequired": "Gambar mesti ditangkap menggunakan kamera peranti",
  "report.photoSizeError": "Saiz gambar tidak boleh melebihi 4MB",
  "report.photoTypeError": "Hanya imej JPEG yang ditangkap kamera diterima",
  "report.submit": "Hantar Laporan",
  "report.submitting": "Menghantar...",
  "report.success": "Laporan berjaya dihantar!",
  "report.error": "Gagal menghantar laporan. Sila cuba lagi.",
  "report.requiredField": "Medan ini diperlukan",

  // Ground Truth Stream
  "groundTruth.title": "Laporan Disahkan Terkini",
  "groundTruth.noReports": "Tiada laporan disahkan tersedia",
  "groundTruth.verified": "Disahkan",
  "groundTruth.district": "Daerah",
  "groundTruth.severity": "Keterukan",
  "groundTruth.time": "Masa",

  // Alerts Page
  "alerts.title": "Langganan Amaran Banjir",
  "alerts.subtitle": "Langgan untuk menerima amaran banjir bagi kawasan anda",
  "alerts.email": "Alamat E-mel",
  "alerts.emailPlaceholder": "Masukkan alamat e-mel anda",
  "alerts.emailError": "Sila masukkan alamat e-mel yang sah",
  "alerts.state": "Negeri",
  "alerts.statePlaceholder": "Pilih negeri",
  "alerts.district": "Daerah",
  "alerts.districtPlaceholder": "Pilih daerah",
  "alerts.threshold": "Ambang Amaran",
  "alerts.thresholdAll": "Semua Amaran",
  "alerts.thresholdWarningConfirmed": "Amaran & Disahkan Sahaja",
  "alerts.thresholdConfirmed": "Disahkan Sahaja",
  "alerts.pushNotifications": "Pemberitahuan Tolak Desktop",
  "alerts.subscribe": "Langgan",
  "alerts.subscribing": "Melanggan...",
  "alerts.subscribeSuccess": "Langganan berjaya ditambah!",
  "alerts.subscribeError": "Gagal melanggan. Sila cuba lagi.",

  // Active Warning Channels
  "channels.title": "Saluran Amaran Aktif",
  "channels.noSubscriptions": "Tiada langganan aktif",
  "channels.email": "E-mel",
  "channels.state": "Negeri",
  "channels.district": "Daerah",
  "channels.threshold": "Ambang",
  "channels.delete": "Buang",
  "channels.deleteConfirm": "Buang langganan ini?",

  // Footer
  "footer.copyright": "© 2025 Banjir Intelligence. Ini adalah Projek Tahun Akhir (FYP) dikuasakan oleh AWS ^^",
  "footer.officialSources": "Sumber Data Rasmi",
  "footer.prabn": "PRABN (Public Infobanjir)",
  "footer.googleFloodHub": "Google Flood Hub",
  "footer.openMeteo": "Open-Meteo",
  "footer.disclaimer": "Penafian: Aplikasi ini dibangunkan sebagai Projek Tahun Akhir (FYP) untuk tujuan akademik sahaja. Ia bukan perkhidmatan rasmi kerajaan. Data dikumpul daripada sumber pihak ketiga dan mungkin tidak menggambarkan keadaan masa nyata. Jangan bergantung sepenuhnya pada aplikasi ini untuk keputusan keselamatan banjir.",

  // Chatbot Page
  "chatbot.title": "Pembantu Banjir",
  "chatbot.subtitle": "Tanya saya tentang status banjir, ramalan, atau langganan amaran anda.",
  "chatbot.placeholder": "Tanya tentang status banjir, ramalan, langganan...",
  "chatbot.send": "Hantar",
  "chatbot.signInRequired": "Sila log masuk untuk menggunakan pembantu banjir.",
  "chatbot.signIn": "Log Masuk",
  "chatbot.thinking": "Sedang berfikir...",
  "chatbot.error": "Ralat berlaku. Sila cuba lagi.",
  "chatbot.errorUnauthorized": "Sesi tamat. Sila log masuk semula.",
  "chatbot.greeting": "Hai! Saya pembantu Banjir Intelligence anda. Saya boleh membantu anda semak status banjir, lihat ramalan, dan urus langganan amaran anda. Apa yang boleh saya bantu hari ini?",
  "chatbot.suggestedQuestions": "Soalan cadangan",
  "chatbot.suggestion.currentStatus": "Apa yang sedang banjir sekarang?",
  "chatbot.suggestion.klangForecast": "Apakah ramalan untuk Klang?",
  "chatbot.suggestion.mySubscriptions": "Tunjukkan langganan amaran saya",
  "chatbot.suggestion.subscribePJ": "Langgankan saya kepada amaran untuk Petaling Jaya",

  // 404 Page
  "notFound.title": "Halaman Tidak Ditemui",
  "notFound.message": "Halaman yang anda cari tidak wujud.",
  "notFound.backToMap": "Kembali ke Peta Banjir",

  // Common / Shared
  "common.loading": "Memuatkan...",
  "common.error": "Ralat telah berlaku",
  "common.retry": "Cuba Semula",
  "common.close": "Tutup",
  "common.save": "Simpan",
  "common.cancel": "Batal",
  "common.confirm": "Sahkan",
  "common.search": "Cari",
  "common.filter": "Tapis",
  "common.noData": "Tiada data tersedia",
  "common.lastUpdated": "Kemas Kini Terakhir",

  // Language
  "language.toggle": "Bahasa",
  "language.en": "English",
  "language.ms": "Bahasa Melayu",

  // Flood Alert Banner (Waze-style)
  "banner.alertQuestion": "Potensi banjir dikesan berhampiran {district}. Adakah anda mengalami banjir?",
  "banner.confirmedQuestion": "Banjir disahkan berhampiran {district}. Adakah banjir masih berlaku di kawasan anda?",
  "banner.yesFlooding": "Ya, ada banjir",
  "banner.noFlooding": "Tidak, selamat",
  "banner.thankYou": "Terima kasih! Maklum balas anda membantu keselamatan komuniti.",

  // SDG Banner
  "sdg.title": "Matlamat Pembangunan Mampan PBB 11",
  "sdg.message": "Menjadikan bandar dan penempatan manusia inklusif, selamat, berdaya tahan dan mampan",
  "sdg.dismiss": "Tutup",
};
