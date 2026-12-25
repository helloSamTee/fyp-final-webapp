import type { Translations } from "@/lib/types";

export const en: Translations = {
  // Header
  "header.title": "BANJIR INTELLIGENCE",
  "header.subtitle": "National Flood Monitoring System",
  "header.lastSynced": "Last Synced",
  "header.threatLevel": "Threat Level",
  "header.civicSensing": "Civic Sensing",
  // "header.monsoonPhase": "Monsoon Phase",

  // Navigation
  "nav.map": "Flood Map",
  "nav.dashboard": "Dashboard",
  "nav.report": "Report",
  "nav.alerts": "Alerts",
  "nav.chatbot": "Assistant",

  // Status Cards
  "status.confirmed": "Confirmed Flood",
  "status.alert": "Alert",
  "status.normal": "Normal",

  // Status Info Popup
  "statusInfo.title": "What do flood statuses mean?",
  "statusInfo.description": "Districts are classified into three flood status levels.",
  "statusInfo.normalDesc": "No flood indicators detected. Both official sources and public reports show no signs of flooding.",
  "statusInfo.alertDesc": "Potential flood. Either an official source (Google Flood Hub / model prediction) or a public/crowdsourcing source (social media posts / user reports) indicates flooding.",
  "statusInfo.confirmedDesc": "Both official and public sources indicate floods, OR the status has been upgraded from Alert as multiple users confirm the flood occurrence.",

  // Severity Levels
  "severity.normal": "Normal",
  "severity.alert": "Alert",
  "severity.confirmed": "Confirmed",

  // Report Severity (user-perceived)
  "severity.minor": "Minor",
  "severity.moderate": "Moderate",
  "severity.severe": "Severe",

  // Map Page
  "map.title": "Flood Map",
  "map.loading": "Loading map...",
  "map.layerControls": "Layer Controls",
  "map.floodMarkers": "Flood Status",
  "map.mlPrediction": "ML Prediction Overlay",
  "map.cameras": "User Reports",
  "map.socialHotspots": "Social Media Hotspots",
  "map.userLocation": "My Location",
  "map.locationPermission": "Enable location to show your position",
  "map.popupDistrict": "District",
  "map.popupState": "State",
  "map.popupSeverity": "Severity",
  "map.popupLastUpdated": "Last Updated",
  "map.zoomIn": "Zoom In",
  "map.zoomOut": "Zoom Out",

  // Regional Status Sidebar
  "sidebar.title": "Regional Status",
  "sidebar.search": "Search districts...",
  "sidebar.filterAll": "All",
  "sidebar.filterConfirmed": "Confirmed",
  "sidebar.filterAlert": "Alert",
  "sidebar.filterNormal": "Normal",
  "sidebar.noResults": "No districts found",

  // Social Feed Panel
  "social.title": "Social Media Feed",
  "social.collapse": "Collapse",
  "social.expand": "Expand",
  "social.noPosts": "No recent posts",
  "social.postedBy": "Posted by",
  "social.platform": "Platform",
  "social.whyHelp.title": "Why does this help?",
  "social.whyHelp.sources": "Posts are collected from TikTok, X (Twitter), and Google News using flood-related keywords for your area.",
  "social.whyHelp.verification": "Each post is automatically reviewed by an AI model  to check if it describes an actual flood event and extract the likely location.",
  "social.whyHelp.impact": "Verified posts act as ground-truth signals that is helpful in raising or confirming the flood status alongside official sensor data.",

  // Camera Views
  "camera.title": "Camera Feeds",
  "camera.lastCaptured": "Last Captured",
  "camera.enlarge": "View Full Size",
  "camera.close": "Close",
  "camera.noFeeds": "No camera feeds available",

  // ML Confidence / Threshold tooltip
  "mlInfo.title": "How are ML Confidence & Threshold calculated?",
  "mlInfo.confidence": "ML Confidence is a score (0-100%) produced by a machine-learning model that weighs sensor (from PRABN) and modelled (Open-Meteo) data,to estimate how likely flooding is right now.",
  "mlInfo.threshold": "Threshold is the minimum confidence score required before the system raises an alert for that district.",
  "mlInfo.impact": "When Confidence rises above the Threshold, the district moves from Normal → Alert. If public reports or Google Flood Hub also confirm flooding, the status upgrades to Confirmed Flood.",

  // Dashboard Page
  "dashboard.title": "National Analytics Dashboard",
  "dashboard.selectDistrict": "Select District",
  "dashboard.timePeriod": "Time Period",
  "dashboard.period24h": "1 Day",
  "dashboard.period7d": "1 Week",
  "dashboard.period30d": "1 Month",
  "dashboard.govSensor": "Government Sensor Data (Hourly)",
  "dashboard.govSensorDesc": "Water level and rainfall readings from government sensors",
  "dashboard.openMeteo": "Open-Meteo Weather (Hourly)",
  "dashboard.openMeteoDesc": "Simulated precipitation forecasts and temperature",
  "dashboard.waterLevel": "Water Level (m)",
  "dashboard.rainfall": "Rainfall (mm/hr)",
  "dashboard.discharge": "Discharge (m³/s)",
  "dashboard.precipitation": "Precipitation (mm)",
  "dashboard.temperature": "Temperature (°C)",
  "dashboard.noData": "No data available for the selected period",
  "dashboard.loading": "Loading sensor data...",

  // Telemetry Compiler
  "telemetry.title": "Civil Protection Telemetry",
  "telemetry.selectTopic": "Select Report Topic",
  "telemetry.rainfallIntensity": "Rainfall Intensity",
  "telemetry.riverLevels": "River Levels",
  "telemetry.evacuationCenters": "Evacuation Centers",
  "telemetry.affectedPopulation": "Affected Population",
  "telemetry.summary": "Summary",
  "telemetry.noData": "No telemetry data available",

  // Hydrological Hub
  "hydro.title": "Hydrological Hub",
  "hydro.environmentalParams": "Environmental Parameters",
  "hydro.precipitationTrends": "Precipitation Trends",
  "hydro.riverBasinGauges": "River Basin Gauges",
  "hydro.temperature": "Temperature",
  "hydro.humidity": "Humidity",
  "hydro.windSpeed": "Wind Speed",
  "hydro.windDirection": "Wind Direction",
  "hydro.currentLevel": "Current Level",
  "hydro.normalLevel": "Normal Level",
  "hydro.alertLevel": "Alert Level",
  "hydro.warningLevel": "Warning Level",
  "hydro.dangerLevel": "Danger Level",

  // Risk Scale Guide
  "riskScale.title": "National Hydrological Risk Scale",
  "riskScale.level": "Level",
  "riskScale.description": "Description",
  "riskScale.actions": "Recommended Actions",
  "riskScale.normalDesc": "Water levels are within safe limits. No flooding expected.",
  "riskScale.normalActions": "No action required. Continue normal activities.",
  "riskScale.alertDesc": "Water levels are rising. Potential flooding in low-lying areas.",
  "riskScale.alertActions": "Monitor updates. Prepare emergency supplies.",
  "riskScale.confirmedDesc": "Flooding is confirmed. Evacuate if instructed.",
  "riskScale.confirmedActions": "Follow evacuation orders. Move to higher ground.",

  // Report Page
  "report.title": "Flood Report",
  "report.subtitle": "Submit a citizen flood report to help authorities respond",
  "report.fullName": "Full Name",
  "report.fullNamePlaceholder": "Enter your full name",
  "report.contactNumber": "Contact Number",
  "report.contactNumberPlaceholder": "Enter your contact number",
  "report.state": "State",
  "report.statePlaceholder": "Select state",
  "report.district": "District",
  "report.districtPlaceholder": "Select district",
  "report.severity": "Flood Severity",
  "report.severityPlaceholder": "Select severity level",
  "report.landmark": "Landmark / Street Name",
  "report.landmarkPlaceholder": "Enter nearby landmark or street name",
  "report.description": "Description",
  "report.descriptionPlaceholder": "Describe the flood situation",
  "report.capturePhoto": "Capture Photo",
  "report.capturePhotoDesc": "Take a live photo using your device camera",
  "report.photoRequired": "Photo must be captured using device camera",
  "report.photoSizeError": "Photo size must not exceed 4MB",
  "report.photoTypeError": "Only camera-captured JPEG images are accepted",
  "report.submit": "Submit Report",
  "report.submitting": "Submitting...",
  "report.success": "Report submitted successfully!",
  "report.error": "Failed to submit report. Please try again.",
  "report.requiredField": "This field is required",

  // Ground Truth Stream
  "groundTruth.title": "Recent Verified Reports",
  "groundTruth.noReports": "No verified reports available",
  "groundTruth.verified": "Verified",
  "groundTruth.district": "District",
  "groundTruth.severity": "Severity",
  "groundTruth.time": "Time",

  // Alerts Page
  "alerts.title": "Flood Alert Subscriptions",
  "alerts.subtitle": "Subscribe to receive flood warnings for your area",
  "alerts.email": "Email Address",
  "alerts.emailPlaceholder": "Enter your email address",
  "alerts.emailError": "Please enter a valid email address",
  "alerts.state": "State",
  "alerts.statePlaceholder": "Select state",
  "alerts.district": "District",
  "alerts.districtPlaceholder": "Select district",
  "alerts.threshold": "Warning Threshold",
  "alerts.thresholdAll": "All Alerts",
  "alerts.thresholdAlertConfirmed": "Alert & Confirmed Only",
  "alerts.thresholdConfirmed": "Confirmed Only",
  "alerts.pushNotifications": "Desktop Push Notifications",
  "alerts.subscribe": "Subscribe",
  "alerts.subscribing": "Subscribing...",
  "alerts.subscribeSuccess": "Subscription added successfully!",
  "alerts.subscribeError": "Failed to subscribe. Please try again.",

  // Active Warning Channels
  "channels.title": "Active Warning Channels",
  "channels.noSubscriptions": "No active subscriptions",
  "channels.email": "Email",
  "channels.state": "State",
  "channels.district": "District",
  "channels.threshold": "Threshold",
  "channels.delete": "Remove",
  "channels.deleteConfirm": "Remove this subscription?",

  // Footer
  "footer.copyright": "© 2025 Banjir Intelligence. This is a Final Year Project (FYP) powered by AWS ^^",
  "footer.officialSources": "Official Data Sources",
  "footer.prabn": "PRABN (Public Infobanjir)",
  "footer.googleFloodHub": "Google Flood Hub",
  "footer.openMeteo": "Open-Meteo",
  "footer.disclaimer": "Disclaimer: This application is developed as a Final Year Project (FYP) for academic purposes only. It is not an official government service. Data is aggregated from third-party sources and may not reflect real-time conditions. Do not rely solely on this application for flood safety decisions.",

  // Chatbot Page
  "chatbot.title": "Flood Assistant",
  "chatbot.subtitle": "Ask me about flood status, forecasts, or your alert subscriptions.",
  "chatbot.placeholder": "Ask about flood status, forecasts, subscriptions...",
  "chatbot.send": "Send",
  "chatbot.signInRequired": "Please sign in to use the flood assistant.",
  "chatbot.signIn": "Sign In",
  "chatbot.thinking": "Thinking...",
  "chatbot.error": "Something went wrong. Please try again.",
  "chatbot.errorUnauthorized": "Session expired. Please sign in again.",
  "chatbot.greeting": "Hi! I'm your Banjir Intelligence assistant. I can help you check flood status, view forecasts, and manage your alert subscriptions. How can I help you today?",
  "chatbot.suggestedQuestions": "Suggested questions",
  "chatbot.suggestion.currentStatus": "What's flooding right now?",
  "chatbot.suggestion.klangForecast": "What's the forecast for Klang?",
  "chatbot.suggestion.mySubscriptions": "Show my alert subscriptions",
  "chatbot.suggestion.subscribePJ": "Subscribe me to alerts for Petaling Jaya",

  // 404 Page
  "notFound.title": "Page Not Found",
  "notFound.message": "The page you are looking for does not exist.",
  "notFound.backToMap": "Back to Flood Map",

  // Common / Shared
  "common.loading": "Loading...",
  "common.error": "An error occurred",
  "common.retry": "Retry",
  "common.close": "Close",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
  "common.search": "Search",
  "common.filter": "Filter",
  "common.noData": "No data available",
  "common.lastUpdated": "Last Updated",

  // Language
  "language.toggle": "Language",
  "language.en": "English",
  "language.ms": "Bahasa Melayu",

  // Flood Alert Banner (Waze-style)
  "banner.alertQuestion": "Potential flooding detected near {district}. Are you experiencing flooding?",
  "banner.confirmedQuestion": "Flooding confirmed near {district}. Is flooding still occurring in your area?",
  "banner.yesFlooding": "Yes, flooding",
  "banner.noFlooding": "No, it's clear",
  "banner.thankYou": "Thank you! Your response helps keep the community safe.",

  // SDG Banner
  "sdg.title": "UN Sustainable Development Goal 11",
  "sdg.message": "Make cities and human settlements inclusive, safe, resilient and sustainable",
  "sdg.dismiss": "Dismiss",
};
