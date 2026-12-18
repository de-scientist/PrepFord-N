# PREPFORD-N PHASE N.1 — AI LINK GENERATION REPORT

**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Reference Product Inspected:** QuizNurse (`C:\Users\gitau\Documents\Nurvia-Prep`)  
**Date:** 2026-12-18

---

## 1. Phase A — QuizNurse AI Link-Generation Investigation

Inspected the actual QuizNurse implementation in `C:\Users\gitau\Documents\Nurvia-Prep`:
- `src/lib/ai-tutor/quiznurse-knowledge.ts`
- `src/components/ai-tutor/SafeMarkdown.tsx`
- `src/components/ai-tutor/AiTutorChatPanel.tsx`
- `src/app/api/ai-tutor/chat/route.ts`

### Key QuizNurse Mechanisms Observed
1. **Approved Destination Registry (`QUIZNURSE_AI_DESTINATION_MAP`):** Derived from `ROUTES` and canonical origin `https://www.quiznurse.com`, excluding admin and internal routes. Each entry provides `{ label, path, url, description }`.
2. **System Prompt Rule (`QUIZNURSE_PLATFORM_SYSTEM_PROMPT`):** Includes a `CRITICAL LINK RULE` requiring clickable Markdown links `[Label](canonicalUrl)` from the approved list, forbidding bare internal paths (`/learner`, `/exams`) and invented routes.
3. **Grounded Fallback Replies (`buildQuizNurseFallbackReply`):** Formats all platform references as clickable Markdown links using `buildCanonicalUrl(...)`.
4. **Protocol & Path Sanitization (`sanitizeMarkdownHref`):** Allows relative paths starting with `/` (blocking protocol-relative `//`) and `http:`/`https:` URLs via `new URL(...)`, rejecting `javascript:`, `data:`, `vbscript:`, `file:`, and malformed URLs.
5. **Pure React Markdown Rendering (`SafeMarkdown.tsx`):** Renders React elements directly without `dangerouslySetInnerHTML`, tokenizing inline code, Markdown links `[label](url)`, bare `https?://` URLs (stripping trailing punctuation), bold, italic, headings, lists, code blocks, and tables.

---

## 2. Phase B — PrepFord AI Implementation Changes

### 2.1 Verified Route Registry & Link Resolver (`src/lib/ai/routeRegistry.ts`)
Created a pathway-aware, verified route registry derived from actual PrepFord routes in `src/app/dashboards/nclex-rn/` and `src/app/dashboards/nclex-pn/`:
- **Pathway-Specific Destinations (`NCLEX_RN` and `NCLEX_PN`):** Dashboard Home, Client Needs, Performance Analytics, CAT Simulator, Readiness Assessment (RAT), StandAlone Practice Quiz, Exam Reports, Study Library, Subjects, Flashcards, Study Notes, Bookmarks, Video Lectures, Community Forum, Message Support, Plans & Billing, Subscription Packages, and Profile & Settings.
- **Shared Public Destinations:** `/`, `/nclex-rn`, `/nclex-pn`, `/auth/login`, `/auth/register`.
- **`resolvePrepFordAiLink(rawHref, activePathway, options)`:**
  - Normalizes `https://www.prepford.com/...` and `https://prepford.com/...` to internal paths for SPA navigation.
  - Blocks `javascript:`, `data:`, `vbscript:`, `file:`, protocol-relative `//`, and malformed URLs.
  - Blocks `/api/...`, `/admin/...`, `/_next/...`, and unverified/unknown routes (e.g., `/page`).
  - Enforces strict RN/PN isolation (`cross-pathway` links are blocked from rendering as clickable links).
  - Enforces authentication awareness (`requiresAuth` destinations are blocked when `authenticated: false`).
  - Permits safe external `http:`/`https:` links with `target="_blank" rel="noopener noreferrer"`.

### 2.2 System Prompt & Action Layer (`src/lib/ai/orchestrator.ts`, `src/lib/ai/actionLayer.ts`)
- `orchestrator.ts`: Injects `buildPrepFordDestinationGuide(pathway)` and `CRITICAL NAVIGATION & LINK RULE` into `buildSystemInstruction`, instructing PrepFord AI to output meaningful Markdown links (`[Study Library](/dashboards/nclex-rn/vista/study/hub)`) and never raw `/page` or unlinked `/dashboards/...` text.
- `actionLayer.ts`: `navigate_resource` now validates target paths through `resolvePrepFordAiLink(rawPath, activePathway)` rather than a simple prefix check.

### 2.3 Pure React Markdown & Link Renderer (`src/components/ai/MarkdownRenderer.tsx`, `src/components/ai/PrepFordAiDrawer.tsx`)
- Replaced `dangerouslySetInnerHTML` + `DOMPurify` with pure React element rendering (matching QuizNurse's `SafeMarkdown.tsx` architecture).
- Renders verified internal links (and canonical `prepford.com` URLs) using Next.js `<Link href={...} onClick={onNavigate}>` so learner sessions and SPA state are preserved and the AI drawer closes on navigation.
- Automatically converts verified bare route references (e.g., `/dashboards/nclex-rn/vista/study/hub`) into meaningful clickable `<Link>` labels (`Study Library`), while leaving unknown routes (`/page`) unlinked.
- Preserves headings, paragraphs, lists, tables, code blocks, inline code, inline math, bold/italic (including inside link labels), and streaming/incremental updates.

---

## 3. Regression Tests (`tests/phase-n1-remediation.test.ts`)

Verified 6 dedicated AI link test cases (`AI-LINK-01` through `AI-LINK-06`):
- Verified internal RN & PN links and canonical `prepford.com` normalization.
- Safe external `https://` links and blocking of `javascript:`, `data:`, `//evil.example.com`, `/page`, `/api/...`, `/admin/...`.
- RN/PN cross-pathway blocking and unauthenticated guard behavior.
- Orchestrator system prompt injection of pathway-specific destinations.
- `navigate_resource` action validation.
- `MarkdownRenderer` Next.js `<Link>` usage without `dangerouslySetInnerHTML`.
