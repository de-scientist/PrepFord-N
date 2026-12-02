# PREPFORD-N — PHASE K
# Frontend Architecture Report

**Date:** 2026-12-02  
**Target Repository:** `c:\Users\gitau\Documents\PrepFord-N`  
**Backend Integration Status:** PAUSED (Zero calls to `explicitbackend.com`)

---

## 1. Layered Frontend-Only Architecture

Phase K establishes a clean, swappable 4-layer architecture that decouples all PrepFord-N UI workspaces from backend availability:

```
Frontend Components (Dashboards, CAT, RAT, StandAlone, Client Needs, Study Studio, Admin)
        ↓
Application Service Facade (`src/lib/frontend-data/service.ts` -> `getFrontendDataService()`)
        ↓
Typed Data Provider Contract (`src/lib/frontend-data/provider.ts` -> `FrontendDataProvider`)
        ↓
Development Fixture Provider (`src/lib/frontend-data/devFixtureProvider.ts` + `devFixtures.ts`)
```

### Key Architectural Guarantees
1. **Drop-in Backend Readiness:** Swapping from development fixtures to a future live backend only requires implementing `FrontendDataProvider` and calling `setFrontendDataProvider(backendAdapter)` without rewriting UI components.
2. **Strict RN/PN Pathway Isolation:** All provider methods accept `NclexPathwayId` (`"NCLEX_RN" | "NCLEX_PN"`), ensuring RN and PN courses, subjects, study resources, question banks, attempts, flashcards, notes, and videos remain isolated.
3. **Zero Sensitive Data in Browser Storage:** Only non-sensitive demonstration state is persisted under `prepford_phase_k_dev_demo_state_v1` in `localStorage`, with a one-click **Reset Demo Data** action on the dashboard.
4. **Preservation of Existing Hardening:** Existing BFF routes, `src/middleware.ts` NCLEX-only route boundaries, and `apiFetch()` external-URL guards remain intact.

---

## 2. Core Data Modules Created

| File | Responsibility |
|---|---|
| `src/lib/frontend-data/types.ts` | Strongly typed domain interfaces across Auth/Profile, Curriculum, Questions, CAT/RAT/StandAlone Attempts, Flashcards (SM-2), Notes, Bookmarks, Videos, Notifications, Subscriptions, Security Sessions, Support, and Admin |
| `src/lib/frontend-data/provider.ts` | Async `FrontendDataProvider` contract |
| `src/lib/frontend-data/devFixtures.ts` | Clinically realistic RN & PN development fixtures (`isSimulated: true`) |
| `src/lib/frontend-data/devFixtureProvider.ts` | Full in-memory + localStorage dev implementation, simulated CAT difficulty selector, 4-tier RAT scorer, and SM-2 spaced repetition engine |
| `src/lib/frontend-data/service.ts` | Singleton facade (`getFrontendDataService`), pathway slug helpers, and dev promo code registry |
