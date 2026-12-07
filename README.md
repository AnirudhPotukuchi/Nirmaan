# Nirmaan One — Lifecycle Beneficiary Tracking System

**Nirmaan One** is a full-stack, open-source lifecycle beneficiary tracking platform built for **Nirmaan Organization**. It unifies fragmented program records into a single longitudinal profile per child or youth—connecting **School Adoption**, **Digital Bridge**, **Skill Development**, and **Impact Hiring**—so program coordinators can track every beneficiary's full journey and automatically identify when someone exiting one intervention qualifies for the next stage of support.

---

## 1. Open-Source Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Frontend UI** | React 19, TypeScript, Tailwind CSS v4, Lucide Icons | Responsive desktop workspace and mobile-first touch interface |
| **Build & Bundling** | Vite 8, `vite-plugin-pwa` (Workbox) | Fast bundling, service worker generation, offline shell caching, Android PWA installability |
| **Backend Server** | Node.js, Express 4, `tsx` | REST API, Firebase ID token verification, eligibility engine, Vite middleware |
| **Database & ORM** | PostgreSQL, `pg` (node-postgres), Drizzle ORM & Drizzle Kit | Relational persistence, connection pooling, type-safe queries, schema migrations |
| **Authentication** | Firebase Authentication (Google Sign-In) & `firebase-admin` | Secure coordinator login with server-side Bearer token verification |

---

## 2. Project File Structure

```text
├── server.ts                          # Express API server + Vite dev/production host
├── index.html                         # HTML shell, Google Fonts, and PWA/mobile meta tags
├── vite.config.ts                     # Vite + Tailwind + VitePWA manifest & Workbox config
├── package.json                       # Scripts (dev, start, build, lint) & dependencies
├── public/
│   ├── icon.svg                       # Vector app icon
│   ├── pwa-192x192.png                # Standard Android/Chromium 192x192 app icon
│   ├── pwa-512x512.png                # Standard Android/Chromium 512x512 app icon
│   ├── pwa-maskable-512x512.png       # Maskable 512x512 icon with safe-zone padding
│   └── apple-touch-icon.png           # 180x180 iOS home-screen icon
└── src/
    ├── main.tsx                       # App mount + service worker registration
    ├── App.tsx                        # Main workspace shell, top navigation bar, and views
    ├── index.css                      # Tailwind v4 setup, typography, sage-emerald theme, print CSS
    ├── types.ts                       # Shared TypeScript interfaces
    ├── contexts/
    │   └── AuthContext.tsx            # Google Sign-In state and popup flow
    ├── hooks/
    │   ├── usePWAInstall.ts           # Handles beforeinstallprompt, standalone & iOS detection
    │   └── useOnlineStatus.ts         # Tracks browser online/offline connectivity
    ├── lib/
    │   ├── firebase.ts                # Client-side Firebase initialization
    │   ├── firebase-admin.ts          # Server-side Firebase Admin initialization
    │   └── api.ts                     # Authenticated fetch helper attaching Bearer ID token
    ├── middleware/
    │   └── auth.ts                    # Express requireAuth middleware + user sync
    ├── db/
    │   ├── schema.ts                  # Drizzle PostgreSQL schema & table relations
    │   ├── drizzle.config.ts          # Drizzle Kit migration configuration
    │   ├── index.ts                   # Lazy pg.Pool connection pool + Drizzle client
    │   ├── users.ts                   # Safe user upsert helper
    │   └── lifecycle.ts               # Core queries, eligibility engine, and reporting logic
    └── components/
        ├── SignInView.tsx             # Editorial split login screen + mobile install button
        ├── OverviewView.tsx           # KPI strip, lifecycle stage funnel, priority transitions
        ├── BeneficiariesView.tsx      # Searchable registry with stage/status/district filters
        ├── TransitionsView.tsx        # Cross-program eligibility review & approval queue
        ├── ReportsView.tsx            # Custom PostgreSQL aggregation reports + CSV/Print export
        ├── ProgramsView.tsx           # Directory of Nirmaan interventions & transition rules
        ├── RegisterBeneficiaryModal.tsx # New unified beneficiary + initial enrollment form
        ├── BeneficiaryDossierModal.tsx  # Full longitudinal profile, outcomes, & timeline log
        ├── PWAInstallButton.tsx       # Native Android install trigger + mobile install guide
        ├── OfflineIndicator.tsx       # Non-intrusive offline connectivity banner
        └── StatusText.tsx             # Accessible semantic status labels with icons
```

---

## 3. PostgreSQL Database Schema

All relational records are stored in PostgreSQL (`src/db/schema.ts`):

1. **`users`**: Stores authenticated coordinator profiles (`uid`, `email`, `name`, `role`, `created_at`).
2. **`programs`**: Defines Nirmaan's intervention stages (`code`, `name`, `stage_order`, `category`, `min_age`, `max_age`, `description`, `next_program_code`, `eligibility_criteria`):
   - `01` **School Adoption** (`SCH-ADOPT`) → transitions to **Digital Bridge** or **Skill Development**
   - `02` **Digital Bridge** (`DIG-BRIDGE`) → transitions to **Skill Development**
   - `03` **Skill Development** (`SKILL-DEV`) → transitions to **Impact Hiring**
   - `04` **Impact Hiring** (`IMP-HIRE`) → terminal placement & retention support
3. **`beneficiaries`**: Holds one unified record per child/youth (`nirmaan_id` e.g. `NRN-2026-0101`, `full_name`, `date_of_birth`, `gender`, `guardian_name`, `phone`, `district`, `state`, `education_level`, `household_income_band`, `current_stage`, `status`).
4. **`enrollments`**: Links each beneficiary to multiple programs over time (`beneficiary_id`, `program_id`, `cohort`, `center_name`, `enrolled_date`, `exit_date`, `enrollment_status`, `attendance_pct`, `assessment_score`, `outcome_summary`).
5. **`transition_recommendations`**: Stores system-generated or coordinator-reviewed eligibility transitions (`beneficiary_id`, `from_program_id`, `to_program_id`, `eligibility_reason`, `priority`, `status`, `reviewed_by_uid`, `notes`).
6. **`lifecycle_events`**: Maintains a chronological audit trail of enrollments, completions, automated transition triggers, counseling sessions, home visits, and job placements.

---

## 4. Step-by-Step Application Workflows

### Step 1: Coordinator Sign-In & Token Verification
1. On initial load, `AuthContext` (`src/contexts/AuthContext.tsx`) listens to Firebase Auth state (`onAuthStateChanged`).
2. Unauthenticated users see `SignInView`, where clicking **Sign in with Google** triggers `signInWithPopup`.
3. Every API request sent by `apiFetch` (`src/lib/api.ts`) retrieves a fresh Firebase ID token in memory (`await user.getIdToken()`) and sends it via `Authorization: Bearer <token>`.
4. On the backend, `requireAuth` (`src/middleware/auth.ts`) verifies the token with `adminAuth.verifyIdToken(token)` and upserts the coordinator into the PostgreSQL `users` table (`getOrCreateUser`).

### Step 2: Registering a Unified Beneficiary
1. Clicking **Register Beneficiary** opens `RegisterBeneficiaryModal`.
2. Submitting the form sends `POST /api/beneficiaries` to `createBeneficiaryWithEnrollment` (`src/db/lifecycle.ts`).
3. The server generates a unique **`NRN-YYYY-XXXX`** Nirmaan ID, inserts the beneficiary into `beneficiaries`, creates their initial row in `enrollments`, and logs an `Enrollment` milestone in `lifecycle_events`.

### Step 3: Viewing & Updating a Beneficiary's Multi-Program Dossier
1. Clicking any beneficiary in **Overview** or **Beneficiaries** opens `BeneficiaryDossierModal`, fetching `GET /api/beneficiaries/:id`.
2. The dossier displays:
   - A 4-stage visual progression track (**School Adoption → Digital Bridge → Skill Development → Impact Hiring**).
   - Full enrollment history with cohort, center, attendance percentage, assessment score, and outcome notes.
   - A chronological **Lifecycle Activity Log** plus a form to log counseling sessions, document verifications, home visits, or placement follow-ups (`POST /api/beneficiaries/:id/events`).
3. Coordinators can click **Update Outcome** on any enrollment (`PATCH /api/enrollments/:id`) to change status to `Completed`, `Exited - Ready for Next`, or `Placed`, or directly enroll the beneficiary in another program (`POST /api/beneficiaries/:id/enrollments`).

### Step 4: Automated Cross-Program Eligibility Evaluation
1. Whenever an enrollment is marked `Completed` or `Exited - Ready for Next`, or when a coordinator clicks **Evaluate Eligibility** in the **Transition Queue** (`POST /api/transitions/evaluate`), the bulk eligibility engine evaluates records at scale:
   - Executes a single SQL query joining completed/exited enrollments with beneficiary profiles and builds `O(1)` lookup sets for existing enrollments and active recommendations.
   - Calculates each beneficiary's current age from `date_of_birth` and applies stage-bridging rules (e.g., School Adoption exits under age 17 or at `Grade 10 Completed` match **Digital Bridge**; older/Grade 12+ exits match **Skill Development**; **Skill Development** graduates match **Impact Hiring**).
   - Batch-inserts new `Pending Review` rows into `transition_recommendations`, batch-updates `beneficiaries.status` to `Transition Ready`, and batch-logs `Transition Triggered` events in `lifecycle_events`.

### Step 5: Approving & Enrolling Transitions
1. In `TransitionsView`, coordinators filter recommendations by `Pending Review`, `Referred`, `Enrolled`, or `All`.
2. Each card supports three actions via `POST /api/transitions/:id/action`:
   - **Approve & Enroll**: Prompts for target cohort and training/placement center, marks the recommendation `Enrolled`, creates a new `Active` enrollment in the next-stage program, updates the beneficiary's `current_stage` and `status`, and logs the transition in `lifecycle_events`.
   - **Mark Referred**: Updates the recommendation to `Referred` and logs a counseling/outreach event.
   - **Dismiss**: Marks the recommendation `Dismissed`.

### Step 6: Custom Impact Reporting & Export
1. Opening **Custom Reports** (`ReportsView`) queries `GET /api/reports/summary` with optional **District** and **Current Stage** filters.
2. PostgreSQL `COUNT` and `GROUP BY` aggregations compute:
   - Total beneficiaries in scope, cross-program retention (beneficiaries enrolled in 2+ stages), enrolled transitions, and pending reviews.
   - **Program Intervention Breakdown**: Total enrollments, active count, completed/exited count, placements, and average assessment score per stage.
   - **District-Wise Reach & Outcomes**: Regional breakdown across Active, Transition Ready, Placed, and Needs Follow-up statuses.
3. Coordinators can click **Print Report** (formatted via `@media print` CSS) or **Export CSV** (`GET /api/reports/export.csv`), which streams filtered records from PostgreSQL in 1,000-row batches.

### Step 7: Android PWA Installation & Offline Support
1. `vite-plugin-pwa` generates the Web App Manifest (`/manifest.webmanifest`) and Workbox service worker (`sw.js`) with precaching for app assets and runtime caching for fonts.
2. `index.html` declares mobile viewport, `#092E26` theme color, and links to standard (`192x192`, `512x512`), maskable (`512x512`), and Apple touch (`180x180`) icons in `public/`.
3. `PWAInstallButton` (`src/components/PWAInstallButton.tsx`) uses `usePWAInstall`:
   - On Android Chrome/Edge when `beforeinstallprompt` fires, clicking **Install Android App** triggers the native OS install prompt to add Nirmaan One directly to the Android home screen in `standalone` mode.
   - When running in desktop/embedded preview or iOS Safari, clicking **Get Mobile App** opens step-by-step installation instructions with a one-click **Copy Link** helper.
   - When already launched from the home screen (`display-mode: standalone`), the install button hides automatically.
4. `OfflineIndicator` monitors `navigator.onLine` and displays a connectivity status banner whenever the device goes offline.

---

## 5. API Endpoints Reference

All `/api/*` endpoints (except `/api/health`) require `Authorization: Bearer <Firebase_ID_Token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/me` | Returns authenticated coordinator profile |
| `GET` | `/api/programs` | Lists configured Nirmaan intervention stages |
| `GET` | `/api/beneficiaries` | Paginated (`page`, `pageSize=50`) list with `search`, `stage`, `status`, `district` filters |
| `GET` | `/api/beneficiaries/:id` | Returns full dossier (enrollments, events, transitions) |
| `POST` | `/api/beneficiaries` | Registers a new unified beneficiary and initial enrollment |
| `POST` | `/api/beneficiaries/:id/enrollments` | Enrolls an existing beneficiary into a program |
| `PATCH` | `/api/enrollments/:id` | Updates enrollment status/score/summary and triggers eligibility check |
| `POST` | `/api/beneficiaries/:id/events` | Logs a counseling, home visit, verification, or placement event |
| `GET` | `/api/transitions` | Paginated (`page`, `pageSize=50`) transition queue with `status` filter |
| `POST` | `/api/transitions/evaluate` | Bulk-scans all beneficiaries and batch-generates new eligible transitions |
| `POST` | `/api/transitions/:id/action` | Processes `refer`, `enroll`, or `dismiss` on a transition |
| `GET` | `/api/reports/summary` | Returns live PostgreSQL `GROUP BY` aggregations for custom reporting |
| `GET` | `/api/reports/export.csv` | Streams filtered beneficiary lifecycle records as a CSV download |

---

## 6. Environment & Running Locally

### Required Environment Variables
- `SQL_HOST` — PostgreSQL host or Cloud SQL Auth Proxy socket path
- `SQL_DB_NAME` — PostgreSQL database name
- `SQL_USER` / `SQL_PASSWORD` — Runtime database credentials (used by `src/db/index.ts`)
- `SQL_ADMIN_USER` / `SQL_ADMIN_PASSWORD` — Migration credentials (used by `src/db/drizzle.config.ts`)
- `PORT` — Server port (defaults to `3000`)
- `firebase-applet-config.json` — Firebase project & OAuth client configuration in workspace root

### Commands
```bash
# 1. Install dependencies
npm install

# 2. Push Drizzle schema to PostgreSQL
npx drizzle-kit push --config=src/db/drizzle.config.ts

# 3. Start development server (Express API + Vite middleware on port 3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build

# 5. Start production server
NODE_ENV=production npm start
```
