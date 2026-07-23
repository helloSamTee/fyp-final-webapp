# Banjir Intelligence — System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React 19 + Vite)                      │
│                         Hosted on S3 + CloudFront (PWA)                      │
│                                                                             │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  ┌───────────────┐  │
│  │  /map       │  │  /dashboard  │  │  /report      │  │  /alerts      │  │
│  │  FloodMap   │  │  Dashboard   │  │  ReportPage   │  │  AlertsPage   │  │
│  │  Leaflet    │  │  Recharts    │  │  CameraCapture│  │  Push Notif   │  │
│  └──────┬──────┘  └──────┬───────┘  └──────┬────────┘  └──────┬────────┘  │
│         │                │                  │                   │           │
│  ┌──────▼──────────────────▼──────────────────▼───────────────────▼──────┐  │
│  │                         CUSTOM HOOKS                                  │  │
│  │  useCurrentDecisions │ useDashboardData │ usePublicPosts │ useAuth    │  │
│  │  useDecisionHistory  │ useHourlyStats   │ useRealtimeUpdates          │  │
│  └──────┬──────────────────┬──────────────────┬───────────────────┬──────┘  │
│         │                  │                  │                   │         │
│  ┌──────▼──────────────────▼──────────────────▼───────────────────▼──────┐  │
│  │                       SERVICE LAYER                                   │  │
│  │  decisionsApi │ dashboardApi │ publicPostsApi │ reportApi │ auth      │  │
│  │  websocket (singleton) │ pushNotifications │ alerts                   │  │
│  └──────┬──────────────────┬──────────────────┬───────────────────┬──────┘  │
│         │                  │                  │                   │         │
│  ┌──────▼──────────────────▼──────────────────▼───────────────────▼──────┐  │
│  │                    CONTEXT PROVIDERS (App.tsx)                         │  │
│  │  AuthProvider → I18nProvider → FloodDataProvider → MapLayerProvider   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────────────────┘
                             │
            ┌────────────────┼────────────────────────────┐
            │ HTTPS (REST)   │ WSS (WebSocket)            │ OAuth2
            ▼                ▼                            ▼
┌───────────────────┐  ┌──────────────────┐  ┌─────────────────────────┐
│  API Gateway REST │  │ API Gateway WS   │  │  AWS Cognito            │
│                   │  │ (floodfyp-       │  │  (Google OAuth2 + PKCE) │
│  • /decisions     │  │  realtime-ws)    │  │                         │
│  • /public-posts  │  │                  │  └─────────────────────────┘
│  • /visualisation │  │  $connect        │
│  • /reports       │  │  $disconnect     │
│  • /report-image  │  │  $default        │
│  • /push-subs     │  │  (subscribe/     │
│  • /hourlystats   │  │   unsubscribe/   │
│                   │  │   ping)          │
└────────┬──────────┘  └────────┬─────────┘
         │                      │
         ▼                      ▼
┌───────────────────────────────────────────────────────────────────────┐
│                        AWS LAMBDA FUNCTIONS                            │
│                                                                       │
│  ┌─────────────────────┐  ┌───────────────────────────────────────┐  │
│  │ Push Notification   │  │ WebSocket Lambdas                     │  │
│  │ Lambda              │  │                                       │  │
│  │ • Register/deregister│  │ • connection_handler.py              │  │
│  │   push subs          │  │   (connect/disconnect/subscribe)    │  │
│  │ • Send Web Push      │  │                                     │  │
│  │   (pywebpush+VAPID) │  │ • broadcast_handler.py              │  │
│  └─────────┬───────────┘  │   (DynamoDB Streams → clients)      │  │
│            │               └───────────────────┬─────────────────┘  │
│            │                                   │                     │
│  ┌─────────▼───────────────────────────────────▼─────────────────┐  │
│  │         External Lambda (hourly-alerts)                       │  │
│  │         • Runs ML predictions hourly                          │  │
│  │         • Writes flood decisions to DynamoDB                  │  │
│  │         • Invokes Push Lambda asynchronously                  │  │
│  └───────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────────┘
         │                                   │
         ▼                                   ▼
┌───────────────────────────────────────────────────────────────────────┐
│                          DynamoDB TABLES                               │
│                                                                       │
│  • floodfyp-hourly-flood-decisions  (PK: district_id, SK: hour_bucket)│
│  • flood-fyp-social-posts           (social media ingestion)          │
│  • floodfyp-user-reports            (citizen reports)                 │
│  • floodfyp-push-subscriptions      (Web Push endpoints)             │
│  • floodfyp-ws-connections          (active WebSocket connections)    │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │  DynamoDB Streams (INSERT events) ──────▶ broadcast_handler     │ │
│  │  (social-posts, user-reports, decisions)                        │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌──────────────────┐
│  S3 Bucket       │
│  (user report    │
│   images via     │
│   presigned URL) │
└──────────────────┘
```

---

## Data Flow Patterns

### 1. Real-Time Updates (WebSocket)

```
DynamoDB Table INSERT
       │
       ▼ (DynamoDB Stream)
broadcast_handler.py
       │
       ▼ (API GW Management API → post_to_connection)
WebSocket API Gateway
       │
       ▼ (WSS message)
wsService (singleton in browser)
       │
       ├──▶ useRealtimeUpdates hook (event bus)
       │         │
       │         ├──▶ FloodDataContext     → updates districts[] severity on map
       │         ├──▶ useCurrentDecisions  → appends new decision to list
       │         ├──▶ usePublicPosts       → prepends new post/report
       │         └──▶ useHourlyStats       → triggers full refetch
       │
       └──▶ Message types:
              • "new_social_post"   → social media ingestion
              • "new_user_report"   → citizen flood report
              • "new_decision"      → hourly ML flood decision
              • "new_hourly_stats"  → updated sensor aggregation
```

### 2. REST API Calls (Request-Response)

```
UI Component
    │
    ▼
Custom Hook (manages cache, loading, error state)
    │
    ▼
Service function (builds URL, fetch(), transforms response)
    │
    ▼
API Gateway → Lambda → DynamoDB
```

### 3. Citizen Report Submission (2-Step Upload)

```
ReportForm.tsx
    │
    ├─1─▶ POST /report-image  → get presigned S3 URL
    │         └─── returns { uploadUrl, fileKey }
    │
    ├─2─▶ PUT to S3 presigned URL (direct image upload)
    │
    └─3─▶ POST /reports  (with imageFileKey + metadata)
              └─── Lambda validates, stores in DynamoDB
                       └─── DynamoDB Stream triggers WebSocket broadcast
```

### 4. Authentication (OAuth2 PKCE)

```
User clicks "Sign In"
    │
    ▼
initiateLogin()  → generates PKCE code_verifier + code_challenge
    │               stores verifier in sessionStorage
    ▼
Redirect to Cognito Hosted UI (Google identity provider)
    │
    ▼
Google OAuth consent → Cognito issues authorization code
    │
    ▼
Redirect to /auth/callback?code=xxx
    │
    ▼
handleCallback() → exchanges code + code_verifier for tokens
    │
    ▼
Tokens stored in localStorage, proactive refresh scheduled at ~55min
```

---

## Repo Structure

```
webapp/
├── frontend/                        # React SPA (Vite + TailwindCSS)
│   ├── src/
│   │   ├── App.tsx                  # Provider tree + router
│   │   ├── routes/router.tsx        # Page routing definitions
│   │   ├── components/
│   │   │   ├── map/                 # FloodMap, DistrictMarker, CameraViews, SocialFeedPanel
│   │   │   ├── dashboard/          # Dashboard, Charts (OpenMeteo, PRABN, GovernmentSensor)
│   │   │   ├── report/             # ReportForm, CameraCapture, GroundTruthStream
│   │   │   ├── alerts/             # AlertsPage, SubscriptionForm, ActiveChannelsList
│   │   │   ├── auth/               # AuthCallbackPage
│   │   │   └── layout/             # AppLayout, Header, Footer, StatusCards
│   │   ├── hooks/                   # Custom React hooks (data fetching + caching)
│   │   │   ├── useFloodDecisions.ts # Current + historical decisions
│   │   │   ├── useDashboardData.ts  # 30-day visualization data
│   │   │   ├── usePublicPosts.ts    # Social posts + user reports
│   │   │   ├── useHourlyStats.ts    # Government sensor aggregation
│   │   │   ├── useRealtimeUpdates.ts# WebSocket event subscription
│   │   │   └── useAuth.ts          # Auth context consumer
│   │   ├── services/                # API communication layer
│   │   │   ├── websocket.ts        # WebSocket singleton (connect, subscribe, dispatch)
│   │   │   ├── decisionsApi.ts     # Flood decisions REST API
│   │   │   ├── dashboardApi.ts     # Dashboard visualization API
│   │   │   ├── publicPostsApi.ts   # Public posts API (with caching + transforms)
│   │   │   ├── reportApi.ts        # Report submission + S3 upload
│   │   │   ├── pushNotifications.ts# Web Push subscription management
│   │   │   ├── auth.ts            # Cognito OAuth2 PKCE implementation
│   │   │   └── api.ts             # Generic fetch wrapper with timeout
│   │   ├── contexts/               # React Context providers
│   │   │   ├── AuthContext.tsx     # Auth state + token lifecycle
│   │   │   ├── FloodDataContext.tsx# Shared flood severity + district data
│   │   │   ├── I18nContext.tsx     # English/Malay translation
│   │   │   └── MapLayerContext.tsx # Map layer toggle state
│   │   ├── lib/                    # Shared utilities
│   │   │   ├── types.ts           # TypeScript interfaces
│   │   │   ├── constants.ts       # Colors, map defaults, routes
│   │   │   ├── utils.ts           # Severity computation, filtering
│   │   │   ├── categorization.ts  # Water level/rainfall category stats
│   │   │   ├── validators.ts      # Form validation
│   │   │   └── auth-types.ts      # Auth interfaces + Cognito config
│   │   └── i18n/                   # Translation dictionaries (en.ts, ms.ts)
│   ├── public/
│   │   └── sw-push.js             # Service Worker for push notifications
│   └── infra/                      # Deployment scripts (S3 + CloudFront)
│
└── backend/
    ├── websocket-lambda/           # Real-time WebSocket pub/sub
    │   ├── template.yaml           # SAM: API GW WebSocket + 2 Lambdas + DynamoDB
    │   ├── connection_handler.py   # Connect/disconnect/subscribe/ping
    │   └── broadcast_handler.py    # DynamoDB Streams → WebSocket broadcast
    │
    └── push-notification-lambda/   # Web Push notifications
        ├── template.yaml           # SAM: Lambda + DynamoDB + API Gateway REST
        ├── handler.py              # Push subscription CRUD + send notifications
        └── alerts_integration.py   # Integration snippet for hourly-alerts Lambda
```

---

## Key Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| **Module-level caching in hooks** | Avoids re-fetching when navigating between pages (5-min for decisions, 30-min for hourly stats) |
| **Client-side time filtering** | Dashboard fetches 30 days once; `useMemo` filters by 24h/7d/30d without extra API calls |
| **WebSocket district routing** | Clients subscribe to specific districts to reduce unnecessary message traffic |
| **DynamoDB Streams → Lambda → WebSocket** | Event-driven real-time updates; no polling required |
| **2-step image upload** | Presigned S3 URLs avoid sending large files through API Gateway (16MB limit) |
| **PKCE + Cognito Hosted UI** | Secure OAuth2 without backend token handling; works for SPA |
| **Singleton WebSocket service** | Single connection shared across all components via `useRealtimeUpdates` hook |
| **PWA with Service Worker** | Enables push notifications even when the app is closed |
