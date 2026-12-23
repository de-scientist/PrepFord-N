# PREPFORD — PHASE N.4.5.2 BACKEND INTEGRATION ACCEPTANCE REPORT

**Date:** 2026-12-22  
**Backend:** ExplicitBackend / .NET Castoline (`https://explicitbackend.com`)

---

## 1. Contract & Boundary Integrity

- All BFF routes under `src/app/api/` preserve existing `.NET Castoline` contracts without invented endpoints or DTOs.
- PrepFord AI (`/api/ai-tutor/chat` and `/api/ai/chat`) continues using the Next.js server-side Gemini integration (`GEMINI_API_KEY` server-only).

## 2. Observed Backend Dependencies (From Prior Live Run `7bd917c`)

- **Working:** `/api/users/user?fetchtype=current` (`200`), `/api/ai-tutor/chat` (`200`), PN `POST /api/auth/support/message` (`200`), subject/exam catalogue endpoints (`200`).
- **Backend-owned defects / limitations:**
  - `explicitbackend.com` does not return or enforce `freeAllowance` (`N452-DEF-11`).
  - Intermittent `500` responses observed on `auth/logout`, `dominion/subscription/item`, `dominion/subscription/package`, `seek?fetchtype=history`, and RN `support/message`.
  - `/api/seek` backend returns mixed-pathway results; frontend `SeekModal` now filters to the active NCLEX pathway.
