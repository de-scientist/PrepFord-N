# PREPFORD-N — PHASE K
# PREform Frontend Feature Inventory

**Reference Repository (Read-Only):** `C:\Users\gitau\Documents\PREform` (`apps/web`)  
**Target Repository:** `c:\Users\gitau\Documents\PrepFord-N`  
**Audit Date:** 2026-12-02  
**PREform Git State:** Untouched (strictly read-only inspection)

---

## 1. Executive Summary & Tech Stack

PREform is an npm-workspace monorepo whose frontend (`apps/web`, `@prepford/web`) is built with Next.js 16.4.3 (App Router), React 19.3.0, Tailwind CSS v4, shadcn/ui (Radix primitives), Recharts 2.15, TanStack React Query 5.62, React Hook Form + Zod, and Lucide icons. It implements an NCLEX-RN and NCLEX-PN preparation platform with four primary user domains:

1. **Public Marketing & Discovery** — Landing page, RN/PN pathway pages, curated study guide catalog, blog, FAQ, testimonials, subscriptions, and shopping cart.
2. **Learner Workspace & Assessment Ecosystem** — Pathway-locked RN and PN dashboards, Tutored CAT, Readiness Assessment Test (RAT), StandAlone exams, 18-type NGN question renderer, Performance Intelligence analytics, AI Study Studio (Notes, Flashcards, SM-2 Spaced Repetition, Topic Quizzes, Curated Guides), Video Library, Profile, and Security Settings.
3. **Authentication & Session Continuity** — Sign-in, sign-up, Google OAuth, forgot/reset password, concurrent-session recovery, pathway enforcement (`rn` vs `pn`), and in-exam reauthentication modal.
4. **Role-Based Admin Console (`/admin`)** — 7 privileged roles, 23 granular capabilities, examination workspaces (StandAlone, RATs, Practice Exams, Question Repository, 18 Question Types), Study Guides & AI Governance, 7-tab Monetization suite, User/Role/Session/IP Security, Media/Video/Blog/Feedback, Reports, and System Monitoring.

---

## 2. Complete Route Inventory (`apps/web/src/app`)

### 2.1 Public, Marketing & Editorial Routes
| Route | Source File | Purpose |
|---|---|---|
| `/` | `app/page.tsx`, `app/home-client.tsx` | Landing page (hero video, pathway cards, course finder, feature showcase, free demo, how it works, study guide preview, testimonials, FAQ, CTA) |
| `/nclex-rn`, `/nclex-pn`, `/programmes/[programme]` | `app/nclex-rn/page.tsx`, `app/nclex-pn/page.tsx`, `app/programmes/[programme]/page.tsx` | Pathway-specific NCLEX-RN & NCLEX-PN product pages |
| `/courses`, `/features`, `/about`, `/educators`, `/faq`, `/contact`, `/testimonials` | `app/{courses,features,about,educators,faq,contact,testimonials}/page.tsx` | Product discovery, social proof, educator outreach, support |
| `/privacy-policy`, `/terms-and-conditions` | `app/privacy-policy/page.tsx`, `app/terms-and-conditions/page.tsx` | Legal documentation |
| `/blog`, `/blog/[slug]` | `app/blog/page.tsx`, `app/blog/[slug]/page.tsx` | Clinical & NCLEX editorial articles |
| `/study-guide`, `/study-guide/[category]`, `/study-guide/[category]/[subject]` | `app/study-guide/**/page.tsx` | Public curated NCLEX study guide catalog with search & High-Yield filters |
| `/subscriptions`, `/cart` | `app/subscriptions/page-client.tsx`, `app/cart/page-client.tsx` | Dynamic plan catalog (RN/PN & billing interval filters), cart, promo codes, checkout |

### 2.2 Authentication Routes
| Route | Source File | Purpose |
|---|---|---|
| `/sign-in` | `app/sign-in/page-client.tsx` | Two-column split sign-in, email/password, Google OAuth, remember-me, concurrent-session lockout recovery |
| `/sign-up` | `app/sign-up/page-client.tsx` | Registration with pathway selection (`rn`/`pn`), `zxcvbn` password strength indicator, Zod validation |
| `/forgot-password` | `app/forgot-password/page.tsx` | Password reset request flow |
| `/reset-password` | `app/reset-password/page.tsx` | Token validation and new password confirmation |

### 2.3 Learner Workspace & Assessment Routes
| Route | Source File | Purpose |
|---|---|---|
| `/dashboard`, `/dashboard/rn`, `/dashboard/pn`, `/learner`, `/learner/nclex-rn`, `/learner/nclex-pn` | `app/dashboard/page-client.tsx`, `components/dashboard/nclex-{rn,pn}-dashboard-view.tsx` | Pathway-locked learner dashboards + embedded Tutored CAT, RAT, and StandAlone exam runner modals, review modal, and report modal |
| `/dashboard/performance`, `/dashboard/{rn,pn}/performance`, `/learner/nclex-{rn,pn}/performance` | `components/learner/performance/performance-intelligence-view.tsx` | Full Performance Intelligence analytics (KPIs, trend, score distribution, Client Needs mastery, Question Review table, Attempt Comparison, Recommendations, Interventions, Report Export) |
| `/dashboard/study` | `components/learner/study-studio/study-studio-overview.tsx` | AI Study Studio hub (deck/card/due/reviewed counts & quick navigation) |
| `/dashboard/study/notes` | `components/learner/study-studio/notes-manager.tsx` | Rich-text personal clinical notes (folders, tags, favourites, pinned, archived, trash, AI summarize/flashcards/quiz) |
| `/dashboard/study/flashcards` | `components/learner/study-studio/study-flashcards-client.tsx` | Manual flashcard deck/card CRUD + curated study guide blueprint generator |
| `/dashboard/study/review` | `components/learner/study-studio/study-review-client.tsx` | SM-2 Spaced Repetition review runner (`Again`/`Hard`/`Good`/`Easy`) with custom drill setup |
| `/dashboard/study/quizzes` | `components/learner/study-studio/topic-quizzes-runner.tsx` | Configurable topic drills with immediate feedback toggle, flagging, results, and "save missed to flashcards" |
| `/dashboard/study/guides` | `components/learner/study-studio/curated-guides-browser.tsx` | Authenticated curated guides browser (clone to personal notes / generate flashcard deck) |
| `/dashboard/videos` | `app/dashboard/videos/page-client.tsx` | Clinical video lecture library with category/pathway/search filters and progress tracking |
| `/dashboard/settings/security` | `app/dashboard/settings/security/page-client.tsx` | Active sessions list, revoke session / revoke all other sessions, security event log |
| `/profile` | `app/profile/page-client.tsx` | 4-tab account profile (Personal + avatar upload, Subscriptions, Security/Password change, Preferences) |

### 2.4 Admin Console Routes (`/admin`)
| Route Group | Source Files | Purpose |
|---|---|---|
| `/admin` | `app/admin/page.tsx`, `components/admin/views/*` | Role-aware overview (Ecosystem, Exam Manager, Content Manager, Reviewer, Instructor views) |
| `/admin/examinations/**` | `standalone/{courses,client-needs,tests}`, `rats`, `practice`, `[id]` | StandAlone Courses/Client Needs/6-stage Test Wizard, RAT 4-tier threshold manager, Practice Exam manager |
| `/admin/questions`, `/admin/question-repository`, `/admin/question-types` | `components/questions/*`, `lib/question-types.ts` | Question CRUD, repository management, 18-type format registry |
| `/admin/study-guides/**`, `/admin/ai` | `lib/admin-study-service.ts`, `app/admin/ai/*` | Study guide/notes/flashcards/quiz oversight + AI Studio governance (model, temperature, quotas, toggles) |
| `/admin/subscriptions` | `components/admin/monetization/*` (7 tabs) | Overview, Plans CRUD, Card Appearance Editor, Manual Authorization, Learner Subscriptions, Transactions Ledger, Revenue Analytics |
| `/admin/users`, `/admin/roles`, `/admin/security/{sessions,ip-rules}`, `/admin/audit-logs` | `lib/admin/authz.ts`, `app/admin/{users,roles,security,audit-logs}/*` | User & RBAC management, session policies, CIDR IP rules, immutable audit log |
| `/admin/{media,videos,blog,feedback,reports,monitoring}` | `app/admin/*` | Media picker/library, video CRUD, blog CMS, learner feedback queue, CSV/PDF reports, system health |

---

## 3. Detailed Feature Functional Analysis (10-Point Profile)

### 3.1 Authentication & Pathway Enforcement
- **What it does:** Cookie-backed authentication (email/password, Google OAuth, forgot/reset password, concurrent-session recovery) and strict RN/PN pathway enforcement (`enforceLearnerPathway`).
- **Accessed at:** `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/profile`, `/dashboard/settings/security`.
- **Components:** `auth-brand-panel.tsx`, `ecg-heartbeat.tsx`, `google-auth-button.tsx`, `password-strength-indicator.tsx`, `auth-loading-skeleton.tsx`.
- **Inputs/Config:** Email, password, full name, pathway (`rn`/`pn`), `rememberMe`, `recoverSessions`.
- **Interactions & State Transitions:** `unauthenticated` → `submitting` → `authenticated` (redirect to `/dashboard/{rn|pn}`) or `CONCURRENT_SESSION_LIMIT_EXCEEDED` → recovery prompt → `authenticated`.
- **RN/PN Relevance:** High — binds candidate learners strictly to RN or PN.

### 3.2 Learner Dashboards (RN & PN)
- **What it does:** Central hub showing personalized welcome, pathway framework, readiness tier, assessment launcher (CAT, RAT, StandAlone), Client Needs mastery, recent activity, study recommendations, and Study Studio shortcuts.
- **Accessed at:** `/dashboard/rn`, `/dashboard/pn` (and `/learner/nclex-{rn,pn}`).
- **Components:** `app/dashboard/page-client.tsx`, `nclex-rn-dashboard-view.tsx`, `nclex-pn-dashboard-view.tsx`, `learner-dashboard-shell.tsx`.
- **RN vs PN Distinctions:**
  - **RN:** 6-step NCSBN CJMM (`Recognize Cues → Analyze Cues → Prioritize Hypotheses → Generate Solutions → Take Action → Evaluate Outcomes`), 8 RN Client Needs (`MOC`, `SIC`, `HPM`, `PSI`, `BCC`, `PHA`, `RRP`, `PPT`).
  - **PN:** 4-step PN Procedural Care (`Focused Data Collection → Critical Cue Escalation → Safe Interventions → Bedside Monitoring`), 8 PN Client Needs (`COC`, `SIC`, `HPM`, `PSI`, `BCC`, `PHT`, `RRP`, `PPA`).

### 3.3 Tutored CAT (Computer Adaptive Testing)
- **What it does:** Adaptive-style practice and assessment experience with configurable item counts (`[1, 5, 20, 40, 65, 85]`), optional Client Need domain filtering, tutor/assessment feedback, calm timer, scratchpad, flagging, and post-exam review/report.
- **Accessed at:** Dashboard `Create Test Now` / `?action=create-test` / `?tab=tutored_cat`.
- **Components:** `app/dashboard/page-client.tsx` (`modal-create-test`, `modal-review-test`, `modal-view-report`), `question-type-renderer.tsx`, `question-flag-button.tsx`, `in-exam-reauth-modal.tsx`.
- **State Transitions:** `configuring` → `in_progress` (session-restorable) → `submitted` → `report_view` / `review_mode`.
- **Note on Psychometrics:** PREform's frontend tracks difficulty bands, question sequence, and 4-tier pass likelihood (`Very High >=75%`, `High 65–74%`, `Borderline 55–64%`, `Low <55%`); without a live IRT backend, PrepFord-N must clearly label simulated adaptive progression as a development simulation.

### 3.4 RAT (Readiness Assessment Test)
- **What it does:** Fixed-length readiness evaluation (`[1, 5, 65, 85, 100, 150]` items) with timed exam mode, non-overlapping 4-tier readiness interpretation (`Very High`, `High`, `Borderline`, `Low`), domain breakdown, recommendations, and post-submission review.
- **Accessed at:** Dashboard `?action=rat` / `?tab=rat`, Admin `/admin/examinations/rats`.
- **RN/PN Relevance:** High — distinct RN and PN readiness banks and Client Needs weighting.

### 3.5 StandAlone Assessment Mode
- **What it does:** Distinct course/subject/Client-Need-scoped standalone tests and custom practice sets, separate from CAT and RAT, with configurable item selection, timer, review, flagging, submission, and retake.
- **Accessed at:** Learner assessments list (`StandAlone` / course-subject exams) and Admin `/admin/examinations/standalone/{courses,client-needs,tests}`.
- **RN/PN Relevance:** High — preserves programme → course → subject → standalone test hierarchy.

### 3.6 Client Needs Ecosystem
- **What it does:** Displays all 8 RN or 8 PN NCSBN Client Needs categories with official blueprint weights, clinical focus descriptions, mastery percentages, weak-area detection, "Not yet assessed" vs `0%` distinction, category-specific assessment launch, and trend tracking.
- **Accessed at:** Dashboard overview, Performance Intelligence, Study Guides, and Admin `/admin/examinations/standalone/client-needs`.

### 3.7 Performance Intelligence Analytics
- **What it does:** Deep analytics across timeframes (`7d`, `30d`, `90d`, `6m`, `all`), KPI summary cards, longitudinal trend chart, score distribution donut/bar chart, Client Needs mastery ranking, Question Intelligence card, paginated/searchable Question Review table (`onlyIncorrect` filter), Attempt Comparison modal, Personalized Recommendations, Interventions tracker, and Report Preview/Export.
- **Components:** `components/learner/performance/*` (12 files) + `components/analytics/*` (11 reusable Recharts wrappers).

### 3.8 AI Study Studio (Notes, Flashcards, SM-2 Review, Topic Quizzes, Curated Guides)
- **What it does:** Complete self-study suite:
  - **Overview:** Live deck/card/due/reviewed counts.
  - **Notes Manager:** Rich-text editor, folders, tags, favourites, pinned, archived, trash, and simulated/AI-assisted summarize/flashcard/quiz actions.
  - **Flashcards:** Deck & card CRUD + curated blueprint deck generation.
  - **SM-2 Review Runner:** Spaced repetition with `Again (0)`, `Hard (1)`, `Good (2)`, `Easy (3)` ratings and custom drill config.
  - **Topic Quizzes:** Configurable topic drills with immediate feedback toggle, flagging, and "save missed to flashcards".
  - **Curated Guides:** Browse guides, clone to Personal Notes, generate Flashcard Deck.

### 3.9 Video Library, Notifications, Subscriptions, Profile, Security & Admin Console
- **Video Library:** Filterable clinical lectures by category, pathway (RN/PN), search, and per-video completion progress.
- **Notifications:** Bell panel with unread count, mark read, mark all read (UI-only localStorage stub in PREform).
- **Subscriptions & Cart:** Pathway/interval filterable plans, promo codes, cart summary, sandbox/demo checkout banner.
- **Profile & Security:** 4-tab profile (personal/avatar, subscriptions, security/password, preferences) + active session management & security events log.
- **Admin Console:** Role-aware dashboard, StandAlone/RAT/Practice exam managers, Question Repository, Study Guides & AI Governance, 7-tab Monetization suite, Users/Roles/Security/Audit Logs, Media/Videos/Blog/Feedback/Reports/Monitoring.

---

## 4. Shared Component & Design Pattern Inventory

- **Layout Shells:** `public-header.tsx`, `public-footer.tsx`, `learner-dashboard-shell.tsx`, `study-studio-shell.tsx`, `admin-shell.tsx`, `announcement-bar.tsx`, `notification-panel.tsx`, `theme-switcher.tsx`.
- **Analytics Primitives (`components/analytics/`):** `analytics-kpi-card`, `analytics-chart-card`, `trend-chart`, `bar-comparison-chart`, `donut-distribution-chart`, `horizontal-ranking-chart`, `activity-timeline`, `chart-filters`, `chart-states`, `chart-tooltip`.
- **Assessment & Question Primitives:** `question-type-renderer` (18 types), `question-flag-button`, `in-exam-reauth-modal`.
- **UI Primitives (`components/ui/`):** `button`, `card`, `badge`, `dialog`, `alert-dialog`, `sheet`, `popover`, `dropdown-menu`, `command`, `scroll-area`, `separator`, `skeleton`, `toggle`, `toggle-group`, `sonner`, `full-page-crud`.
