# PREPFORD-N — PHASE G BACKEND CONTRACT STATUS REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Date (UTC):** `2026-12-02`
- **Gates:** `G-10` (CAT Backend Capability / Honest Pending State), `G-11` (SM-2 Persistence / Honest Session-Only State)
- **Owner:** Backend Engineering Owner (for future backend implementation)
- **Status:** **NON-BLOCKING — HONEST PENDING STATES VERIFIED (`G-10`: CLOSED, `G-11`: CLOSED)**

---

## 1. CAT IRT Backend Contract (`G-10`)

| Aspect | Verified Status | Evidence |
|---|---|---|
| **Backend Availability** | **UNAVAILABLE (Pending Backend Engineering)** | No documented OpenAPI/Swagger specification or live HTTPS contract exists for CAT IRT sessions. Read-only probe to `/api/castoline/strata/assessment/cat/sessions` on the legacy HTTP host returned an unauthenticated `HTTP 302` redirect (no public contract or documented endpoint). |
| **Required Future Endpoints** | `POST /api/castoline/strata/assessment/cat/sessions`<br>`POST /api/castoline/strata/assessment/cat/sessions/{id}/next` | Must enforce learner authentication, ownership, `NCLEX_RN` / `NCLEX_PN` pathway validation, subscription eligibility, IRT ability (`theta`) estimation, 95% confidence-interval stopping rules, and session persistence. |
| **Frontend Behavior (Verified)** | **HONEST `Backend Pending` UI** | Playwright browser QA (`RN-CAT-01`) confirmed clicking `CAT Simulation` opens the accessible `CAT Simulation Status` dialog explicitly disclosing `Backend Pending` and directing learners to DIY Custom Tests, with zero fabricated adaptive scores or fake sessions. |
| **Integration Readiness** | **Not Ready for Integration** | No speculative client code was integrated; awaits authoritative backend contract. |

---

## 2. SM-2 Flashcard Review Persistence Contract (`G-11`)

| Aspect | Verified Status | Evidence |
|---|---|---|
| **Target Backend Contract** | `POST /api/castoline/strata/study/flashcards/review`<br>`GET /api/castoline/strata/study/flashcards/decks` | **UNAVAILABLE** — Read-only probes returned `HTTP 302` redirects; no backend persistence contract has been published or verified via authenticated round trip. |
| **Local BFF Contract (`src/app/api/learner/flashcards/route.ts`)** | **VERIFIED (Honest HTTP `501`)** | `GET /api/learner/flashcards?pathway=NCLEX_RN|NCLEX_PN` enforces learner session (`HTTP 401` unauthenticated, verified in `BFF-FC-01`) and strict pathway isolation (`HTTP 403` cross-pathway), returning `persistenceSupported: false` and `missingBackendContract: "POST /api/castoline/strata/study/flashcards/review"`.<br>`POST /api/learner/flashcards` validates session, pathway ownership, card-ID prefix (`nclex-rn:` / `nclex-pn:`), `answerRevealed: true`, and rating (`0..3`), computes canonical SM-2 schedule via `computeSm2Schedule()`, and returns honest **HTTP `501 Not Implemented`** with `persistenceSupported: false` (`SM2-01`, `SM2-02`, `SM2-03` passed). |
| **Frontend Behavior (Verified)** | **HONEST `In-Session SM-2 Mode`** | Playwright browser QA (`NCLEX-RN-FC-01`, `NCLEX-PN-FC-01`) verified rating buttons remain disabled until `Reveal Answer` is clicked, rating `Good` updates `Reviewed: 1`, and the UI clearly displays `In-Session SM-2 Mode` and `Session-only until backend persistence is enabled`. |
| **Required Future Backend Schema** | Request: `{ pathway, cardId, answerRevealed: true, rating: 0..3, previousIntervalDays, previousEaseFactor, previousRepetitionCount }`<br>Response: `{ intervalDays, easeFactor, repetitionCount, nextDueAt }` | Must enforce learner authentication, ownership, pathway validation, duplicate-submission protection, and durable database retrieval across reloads. |

---

## 3. Gate Decisions

- **Gate `G-10` (CAT):** **CLOSED (Non-Blocking)** — Honest `Backend Pending` state verified; no false capability advertised.
- **Gate `G-11` (SM-2):** **CLOSED (Non-Blocking)** — Honest HTTP `501` BFF contract and `In-Session SM-2 Mode` disclosure verified; no fake persisted history claimed.
