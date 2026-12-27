# PREPFORD PHASE N.5.1 — VERCEL DEPLOYMENT VERIFICATION

**Date:** 2026-12-27  
**Production URL:** `https://www.prepford.com`  
**Classification:** **FAIL / DEPLOYMENT STALE (PRE-N.5 SOURCE LIVE)**

---

## 1. Deployment Tooling Discovery

- Repository contains no `.vercel/` directory and no `vercel.json`.
- No global `vercel` CLI is installed (`Get-Command vercel` returned empty) and no Vercel plugin account is connected (`list_plugin_accounts` returned none).

## 2. Live Production Probe Evidence

Executed HTTP and Playwright probes against `https://www.prepford.com` on 2026-12-27:

1. **Response Headers (`Invoke-WebRequest -Uri "https://www.prepford.com"`):**
   - `Server: Vercel`
   - `X-Vercel-Cache: HIT`
   - `X-Vercel-Id: cpt1::9d7rp-1798340340331-30ba0456660a`
   - `Date: Sun, 27 Dec 2026 02:59:01 GMT`
   - `Age: 323434` (~3.74 days old, consistent with the 2026-12-23 pre-N.5 deployment at `upstream/main` `b8385d47`).

2. **Phase N.5 Route Probes on `https://www.prepford.com` vs Local Production (`http://127.0.0.1:3099`):**
   - `/dashboards/nclex-rn/vista/study/cheat-sheets`: Live `404` | Local `200`
   - `/dashboards/nclex-rn/vista/study/schedule`: Live `404` | Local `200`
   - `/dashboards/nclex-rn/vista/study/question-of-the-day`: Live `404` | Local `200`
   - `/dashboards/nclex-rn/vista/study/case-studies`: Live `404` | Local `200`
   - `/dashboards/nclex-rn/vista/study/question-types`: Live `404` | Local `200`

3. **Live Browser QA (`npm run qa:browser` against `https://www.prepford.com`):**
   - `RN-DASH-01` & `PN-DASH-01` timed out waiting for `[data-pathway="NCLEX_RN"]` / `[data-pathway="NCLEX_PN"]` (added in N.5).
   - `NCLEX-RN-FC-01` & `NCLEX-PN-FC-01` timed out waiting for legacy `Reveal Answer` button instead of N.5 fail-closed empty state.
   - All 4 of these checks **passed** against local production (`http://127.0.0.1:3099`) built from `2962430c`.

## 3. Root Cause & Required Action

- **Root Cause:** `https://www.prepford.com` is serving a pre-N.5 build (~2026-12-23, matching `upstream/main` `b8385d47`), while Phase N.5 (`0c2075eb`) and Phase N.4.14 (`2962430c`) reside on `origin/main` (16 commits ahead of `upstream/main`).
- **Required Action:** An authorized administrator must synchronize the Vercel production source (`origin/main` or fast-forward `upstream/main` to `main`) and verify the resulting Vercel production build/deployment serves `2962430c`+ (and the Phase N.5.1 merge commit).
