# Daily Tracker Pro – System Summary

## 1. System Purpose

**Problem the system solves:**  
Teams lack a single place to capture daily work, get AI insights, and have managers review progress. Work stays in emails, chats, or ad‑hoc tools, so visibility and accountability are low.

**What it does:**  
Daily Tracker Pro is an **AI‑powered daily work tracker** where:

- **Employees** write short daily updates (trackers).
- **AI** analyzes content and produces summaries, productivity signals, and blockers.
- **Managers** see trackers (via hierarchy or explicit share), review, approve/reject, and comment.
- **Everyone** can use a chat assistant and see analytics.

**Target users:**

| User type   | Role in app | Main actions |
|------------|-------------|--------------|
| **Employee** | EMPLOYEE   | Submit daily trackers, view own history, see AI insights, use chat, see own analytics. |
| **Manager**  | MANAGER    | See team trackers (subordinates + shared), approve/reject, comment, view team analytics. |
| **Leadership / Admin** | ADMIN | Same as manager; can be extended for org-wide views. |

---

## 2. Major Features

| Feature | Backend | Frontend | Status |
|--------|---------|----------|--------|
| **Auth** | POST /auth/login, /auth/register, JWT | Login page, authStore (Zustand), token in localStorage | ✅ |
| **Daily tracker** | POST /tracker/create, GET /tracker/my, /tracker/shared-with-me, POST /tracker/comment, GET /tracker/:id | Tracker form, tracker history, TrackerItem | ✅ |
| **AI analysis** | Queue job → AiAnalysisService (stub AI) → AiReport, GET /ai-reports/:trackerId | Dashboard AI insights, getAiReport | ✅ (AI is stub) |
| **Manager review** | GET/POST /manager/submissions, approve, reject, comment | Manager page, TeamTrackerList, TrackerReviewPanel, ApprovalButtons, CommentBox | ✅ |
| **Hierarchy sharing** | TrackerService: MANAGER visibility → TrackerShare for author.managerId; getSharedWithMe by managerId or share | shared-with-me API; frontend can list shared | ✅ |
| **Chat assistant** | POST /chat, ContextBuilderService (recent trackers), AiService (stub) | Chat page, ChatWindow, MessageBubble, ChatInput | ✅ (AI stub) |
| **Analytics** | GET /analytics/me, /analytics/team (from DB + AiReport) | Dashboard, Analytics page, ProductivityChart, TeamStats | ✅ |
| **Notifications** | GET /notifications, POST /notifications/:id/read; queue creates TRACKER_CREATED, AI_ANALYSIS_COMPLETED, REVIEW_UPDATED | Notifications page, NotificationList, NotificationItem | ✅ |
| **Voice** | POST /voice/upload → enqueue transcription → TranscriptionProcessor (stub STT) → creates tracker + AI job | Optional voice field in tracker form (text only) | ⚠️ Backend ready; frontend does not call voice API |

---

## 3. End-to-End Workflow

### User authentication
1. User submits email/password on **/login**.
2. Frontend calls **authService.login** → POST **/auth/login**.
3. Backend validates credentials, returns JWT + user (AuthService).
4. Frontend stores **accessToken** and **user** in Zustand + localStorage.
5. All later API calls send **Authorization: Bearer &lt;token&gt;** (Axios interceptor).

### Daily tracker submission
1. User writes content (and optional voice text) on **/tracker**.
2. Frontend calls **trackerService.submitDailyUpdate** → POST **/tracker/create** with `{ content, date?, visibility? }`.
3. **TrackerService.createTracker**: creates DailyTracker, optionally creates TrackerShare for manager (if visibility=MANAGER and author has managerId), enqueues **ai-analysis** job, enqueues **notification** job (TRACKER_CREATED).
4. Response: `{ id, status }` (status PENDING_AI).
5. Frontend invalidates tracker + dashboard queries.

### AI analysis pipeline
1. **AiAnalysisProcessor** consumes **analyze-tracker** from **ai-analysis** queue (payload: trackerId, content).
2. **AiAnalysisService.analyzeTracker**: loads tracker, calls **callAiModel** (currently stub: summary, productivity MEDIUM, no tasks/blockers), upserts **AiReport**, sets tracker status to PROCESSED, enqueues **notification** (AI_ANALYSIS_COMPLETED).
3. Frontend can GET **/ai-reports/:trackerId** (trackerService.getAiReport) to show insights on dashboard or elsewhere.

### Manager review
1. Manager opens **/manager**; frontend calls **managerService.listSubmissions** → GET **/manager/submissions** (ManagerReviewService.listTeamSubmissions: trackers where author.managerId = me or shared with me).
2. Manager selects a tracker; frontend calls **getSubmission(id)** → GET **/manager/submissions/:id** (tracker + reviews + aiReport).
3. Manager clicks Approve/Reject or adds comment: **approveSubmission**, **rejectSubmission**, or **commentOnSubmission** (comment uses POST **/tracker/comment** with trackerId).
4. **ManagerReviewService.approve/reject** upserts TrackerReview and enqueues **notification** (REVIEW_UPDATED) to author.
5. **TrackerService.addComment** creates TrackerComment (no notification).

### Hierarchy sharing
- On **createTracker** with visibility MANAGER: if User.managerId exists, a **TrackerShare** row is created for that manager.
- **getSharedWithMe** (GET /tracker/shared-with-me): returns trackers where current user is author’s manager OR in TrackerShare.
- **ManagerReviewService** uses the same idea: list trackers where author.managerId = manager or shares contain manager.

### Chat assistant
1. User sends message on **/chat**; frontend calls **chatService.sendChat** → POST **/chat** with `{ message, contextType? }`.
2. **ChatService.chat**: **ContextBuilderService.buildContextForUser** loads recent DailyTrackers for user (contextType ‘team’ still uses self for now); builds prompt; **AiService.generateReply** (stub) returns reply; ChatMessage rows (user + assistant) saved; returns **{ reply }**.
3. Frontend appends user message and assistant reply to UI.

### Analytics
1. **GET /analytics/me**: AnalyticsService.getMyAnalytics – count trackers, aggregate AiReport (productivity score, blockers count) for the user in date range.
2. **GET /analytics/team**: getTeamAnalytics – count trackers, aggregate reports, TrackerReview statuses (approval rate).
3. Frontend **/dashboard** and **/analytics** use **analyticsService.getMyAnalytics** and **getTeamAnalytics** with TanStack Query; ProductivityChart and TeamStats display data.

### Notifications
1. **NotificationProcessor** consumes **notify** from **notification** queue (TRACKER_CREATED, AI_ANALYSIS_COMPLETED, REVIEW_UPDATED); NotificationService creates Notification for the target user.
2. Frontend **/notifications** calls **notificationService.listNotifications** and **markNotificationRead** (GET /notifications, POST /notifications/:id/read).

---

## 4. Backend Module Architecture

```
apps/api/src
├── app.module.ts          # Imports all feature modules + queue processors
├── main.ts                # Nest app, CORS, global interceptors/filters, Bull Board at /admin/queues
├── config/                # ConfigModule, ConfigService (env)
├── prisma/                # PrismaModule, PrismaService
├── queues/
│   ├── queues.module.ts  # Bull queues: ai-analysis, transcription, notification, analytics-refresh
│   ├── ai-analysis.processor.ts    # Job 'analyze-tracker' → AiAnalysisService.analyzeTracker
│   ├── transcription.processor.ts  # Job 'transcribe-audio' → create tracker + enqueue ai-analysis
│   ├── notification.processor.ts   # Job 'notify' → NotificationService (TRACKER_CREATED | AI_ANALYSIS_COMPLETED | REVIEW_UPDATED)
│   └── analytics-refresh.processor.ts # Job 'refresh-team-analytics' → AnalyticsService.getTeamAnalytics
├── routes/
│   ├── routes.module.ts  # TrackerController
│   └── tracker.controller.ts  # POST create, GET my, shared-with-me, :id, POST comment, :id/comment
├── modules/
│   ├── auth/             # Login, register, JWT strategy, guards
│   ├── user/             # GET me, :id, PATCH :id
│   ├── tracker/          # TrackerService, TrackerReviewService, TrackerReviewController (tracker/review)
│   ├── manager-review/   # ManagerReviewController (manager/submissions), ManagerReviewService
│   ├── daily-tracker/    # Legacy DailyTrackerController (daily-tracker/submissions) + DailyTrackerService
│   ├── chat/             # ChatController (POST /chat), ChatService, AiService (stub), ContextBuilderService
│   ├── voice/            # VoiceController (POST upload), VoiceService → transcription queue
│   ├── ai-analysis/      # AiAnalysisService, AiAnalysisController (GET ai-reports/:trackerId)
│   ├── analytics/        # AnalyticsService, AnalyticsController (GET analytics/me, team)
│   ├── notification/     # NotificationService, NotificationController (GET, POST :id/read)
│   └── health/           # HealthController (GET health), PrismaHealthIndicatorService
├── common/               # RolesGuard, Roles decorator, logging interceptor, response interceptor, AllExceptionsFilter
├── gateways/             # AppGateway (WebSocket – optional)
└── types/                # passport-jwt.d.ts, express-multer.d.ts
```

**Key interactions:**
- **TrackerService** → Prisma, AI_ANALYSIS_QUEUE, NOTIFICATION_QUEUE.
- **AiAnalysisService** → Prisma, NOTIFICATION_QUEUE (after processing).
- **TrackerReviewService** (tracker/review) → Prisma, NOTIFICATION_QUEUE (approve/reject).
- **ManagerReviewService** → Prisma only (REST manager/submissions).
- **ChatService** → Prisma, AiService, ContextBuilderService.
- **VoiceService** → TRANSCRIPTION_QUEUE; **TranscriptionProcessor** → Prisma, AI_ANALYSIS_QUEUE.

---

## 5. Frontend Module Architecture

**Note:** Frontend lives in **frontend/** (repo root). There is no **apps/frontend** folder.

```
frontend/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # Root layout, LayoutContent, ToastContainer
│   ├── providers.tsx      # TanStack QueryClientProvider
│   ├── page.tsx           # Home
│   ├── login/page.tsx     # Login → authService
│   ├── dashboard/page.tsx # trackerService + analyticsService, StatsCard, RecentTrackers, ProductivitySummary, AI insights
│   ├── tracker/page.tsx   # trackerService, TrackerForm, TrackerHistory
│   ├── chat/page.tsx      # chatService, ChatWindow, MessageBubble, ChatInput
│   ├── manager/page.tsx   # managerService, TeamTrackerList, TrackerReviewPanel
│   ├── analytics/page.tsx # analyticsService, ProductivityChart, TeamStats
│   └── notifications/page.tsx # notificationService, NotificationList
├── components/
│   ├── dashboard/         # StatsCard, RecentTrackers, ProductivitySummary
│   ├── tracker/           # TrackerForm, TrackerHistory, TrackerItem
│   ├── chat/              # ChatWindow, MessageBubble, ChatInput
│   ├── manager/           # TeamTrackerList, TrackerReviewPanel, ApprovalButtons, CommentBox
│   ├── analytics/         # ProductivityChart (Recharts), TeamStats
│   ├── notifications/     # NotificationList, NotificationItem
│   ├── layout/            # Sidebar, Header, LayoutContent
│   └── ui/                # ToastContainer
├── services/              # authService, trackerService, chatService, managerService, analyticsService, notificationService, apiClient
├── store/                 # authStore (Zustand), useAuthStore, uiStore (toasts)
├── hooks/                 # useAuthGuard, useApi
├── types/                 # Re-exports User, Tracker, Notification, Analytics, ManagerReview, etc.
└── utils/                 # cn, formatDate, formatDateTime, apiClient (re-export)
```

**Page → service mapping:**

| Page            | Services used |
|-----------------|----------------|
| /login          | authService |
| /dashboard      | trackerService (getMySubmissions, getAiReport), analyticsService (getMyAnalytics) |
| /tracker         | trackerService (getMySubmissions, submitDailyUpdate) |
| /chat            | chatService (sendChat) |
| /manager         | managerService (listSubmissions, getSubmission, approve, reject, commentOnSubmission) |
| /analytics       | analyticsService (getMyAnalytics, getTeamAnalytics) |
| /notifications   | notificationService (listNotifications, markNotificationRead) |

---

## 6. Data Flow Diagram (Text)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (Next.js)                                  │
│  /login  /dashboard  /tracker  /chat  /manager  /analytics  /notifications     │
│     │         │          │       │        │          │            │              │
│     ▼         ▼          ▼       ▼        ▼          ▼            ▼              │
│  authService  trackerService  chatService  managerService  analyticsService     │
│  (Zustand + localStorage token)  notificationService                           │
│                    │                                                            │
│                    ▼                                                            │
│              apiClient (Axios) ─── Authorization: Bearer <token>               │
└───────────────────────────────────────┬─────────────────────────────────────────┘
                                         │
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND (NestJS)                                     │
│  /auth/login,register  /tracker/*  /chat  /manager/*  /analytics/*  /notifications│
│  /ai-reports/:id  /voice/upload  /health  /admin/queues (Bull Board)             │
│                    │                                                             │
│  ┌─────────────────┼─────────────────────────────────────────────────────────┐  │
│  │                 ▼                                                         │  │
│  │  TrackerService.createTracker                                             │  │
│  │    → Prisma: DailyTracker (+ TrackerShare if MANAGER + author.managerId)  │  │
│  │    → AI_ANALYSIS_QUEUE.add('analyze-tracker')                             │  │
│  │    → NOTIFICATION_QUEUE.add('notify', TRACKER_CREATED)                     │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
│                                         │                                         │
│  ┌─────────────────────────────────────┼─────────────────────────────────────┐  │
│  │  AiAnalysisProcessor                 ▼                                     │  │
│  │    → AiAnalysisService.analyzeTracker                                       │  │
│  │       → callAiModel (stub) → Prisma: AiReport, DailyTracker.status=PROCESSED│  │
│  │       → NOTIFICATION_QUEUE.add('notify', AI_ANALYSIS_COMPLETED)            │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                         │                                         │
│  ┌─────────────────────────────────────┼─────────────────────────────────────┐  │
│  │  NotificationProcessor               ▼                                     │  │
│  │    → NotificationService.notify* → Prisma: Notification                    │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                   │
│  Manager: ManagerReviewService.approve/reject                                     │
│    → Prisma: TrackerReview                                                        │
│    → NOTIFICATION_QUEUE.add('notify', REVIEW_UPDATED) → author                    │
└─────────────────────────────────────────────────────────────────────────────────┘
                                         │
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  PostgreSQL (Prisma)  │  Redis (Bull queues)                                      │
│  User, DailyTracker, TrackerShare, TrackerReview, TrackerComment, AiReport,     │
│  Notification, ChatMessage, Workspace, Project, Task, ...                       │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**Tracker lifecycle (sequence):**
1. User writes tracker → **POST /tracker/create** → TrackerService creates DailyTracker, TrackerShare (if manager), enqueues **ai-analysis** + **notification**.
2. Tracker stored (DB).
3. **AiAnalysisProcessor** runs → AiAnalysisService analyzes content (stub), writes AiReport, sets status PROCESSED, enqueues **AI_ANALYSIS_COMPLETED** notification.
4. Tracker already shared with manager via TrackerShare (on create).
5. Manager reviews/approves/rejects → ManagerReviewService + TrackerReview; REVIEW_UPDATED notification to author.
6. Analytics: **GET /analytics/me** and **/analytics/team** read from Prisma (DailyTracker, AiReport, TrackerReview) and compute counts/scores; analytics-refresh job can refresh team metrics.

---

## 7. Queue Jobs and AI Processing

| Queue                 | Job name              | Producer                    | Consumer / Handler |
|-----------------------|------------------------|-----------------------------|---------------------|
| **ai-analysis**       | analyze-tracker        | TrackerService, TranscriptionProcessor | AiAnalysisProcessor → AiAnalysisService.analyzeTracker |
| **transcription**      | transcribe-audio       | VoiceService (after upload) | TranscriptionProcessor → create DailyTracker + enqueue ai-analysis |
| **notification**      | notify                 | TrackerService, AiAnalysisService, TrackerReviewService | NotificationProcessor → NotificationService (TRACKER_CREATED, AI_ANALYSIS_COMPLETED, REVIEW_UPDATED) |
| **analytics-refresh** | refresh-team-analytics | (can be triggered by cron or API) | AnalyticsRefreshProcessor → AnalyticsService.getTeamAnalytics |

**AI currently implemented as stubs:**
- **AiAnalysisService.callAiModel**: returns fixed summary/productivity (no real LLM).
- **ChatService** → **AiService.generateReply**: returns stub string (no real LLM).
- **TranscriptionProcessor.callStt**: returns stub text (no real STT).

---

## 8. Missing or Incomplete Features

| Item | Description |
|------|-------------|
| **Real AI integration** | AiAnalysisService and AiService are stubs; no OpenAI/other LLM or STT provider wired. |
| **Voice in frontend** | Voice upload API exists (POST /voice/upload → transcription queue); frontend tracker form does not call it (only optional text field for “voice transcription”). |
| **Team context in chat** | ContextBuilderService “team” mode falls back to “self”; no true team trackers in chat context. |
| **Auth guard on frontend** | useAuthGuard exists but is not used in layout or routes; protected routes are not redirected to login on the client. |
| **User.role in API** | Auth buildAuthResponse may need to include role from DB; Prisma User has role. |
| **Password field in schema** | Auth uses (user as any).passwordHash; if not in schema, migrations may have added it or it is missing. |
| **Workspace/Project/Task** | Schema has Workspace, Project, Task, ActivityLog; no backend routes or frontend for them (likely future scope). |
| **Real-time updates** | AppGateway exists; no clear use of WebSockets for live notifications or tracker updates. |
| **Analytics persistence** | Analytics-refresh job calls getTeamAnalytics but does not persist results; no cached analytics table. |
| **Email in notifications** | Notification model has emailSent; no email sender implemented. |

---

*Document generated from repository scan. Backend: apps/api. Frontend: frontend/ (root).*
