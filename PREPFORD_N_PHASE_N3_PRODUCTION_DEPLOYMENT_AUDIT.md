# PREPFORD-N — PHASE N.3 PRODUCTION DEPLOYMENT AUDIT

**Date:** 2026-12-18  
**Production URL:** `https://www.prepford.com`  
**Local Release Candidate:** `a666b78` + uncommitted Phase N.1/N.2 changes (`main`)

---

## 1. Hosting & Build Configuration

| Field | Finding |
|---|---|
| **Production URL** | `https://www.prepford.com` |
| **Hosting provider** | **Vercel** (verified via HTTP `HEAD` response headers: `Server: Vercel`, `X-Vercel-Cache: HIT`, `X-Vercel-Id: cpt1::jrrcw-1797597302108-a7e421a25b95`, `X-Nextjs-Prerender: 1`) |
| **Connected repository** | **Unverified locally** (no `.vercel/` directory, no `.github/workflows/`, `vercel` CLI not installed; local remotes are `origin` = `https://github.com/de-scientist/PrepFord-N.git` and `upstream` = `https://github.com/rhenisstate-stack/PrepFord.git`) |
| **Production branch** | **Unverified locally** (assumed `main` on connected Vercel project; must be confirmed in Vercel Dashboard) |
| **Build command** | `npm run build` (`next build` per `package.json`) |
| **Install command** | Standard npm install (`package-lock.json` present) |
| **Output configuration** | Next.js App Router (`next`: `^15.5.29`, React `18.3.1`, `next.config.ts` with `rewrites()` and `headers()`) |
| **Deployed commit** | **Unavailable via public headers** (no public version endpoint; live UI exhibits pre-Phase-N `"Phase K"` / `"Frontend Development Mode"` banner on `/dashboards/nclex-{rn,pn}`) |
| **Deployment timestamp** | **Unavailable via public headers** (`Date` header: `Fri, 18 Dec 2026 12:35:02 GMT`, `Age: 17162` on cached `/`) |
| **Local release candidate** | `a666b78f012b0e47c5031fe7ec4b9b0e1bf892a1` + uncommitted Phase N.1/N.2 changes (`11` modified tracked files, `src/lib/ai/routeRegistry.ts`, `2` test files) |
| **Deployment difference** | Local `main` is `3` commits ahead of `origin/main` & `upstream/main` (`ba2910a`) plus uncommitted Phase N.1/N.2 fixes; live `https://www.prepford.com` still serves a pre-Phase-N build (`N2-04`) |
| **Confidence** | **High** on hosting provider (Vercel) and deployment drift (`N2-04`); **Low / Unverified** on exact Vercel-connected Git remote, branch, and deployed commit SHA without Vercel dashboard access |

---

## 2. Production Environment Compatibility (Variable Names Only)

No environment variable values are printed or inspected. Based on `src/`, `next.config.ts`, and `.env.example`, production requires:

- **Server-only secrets (must NOT be `NEXT_PUBLIC_*`):**
  - `SKEW_LINE_APP_KEY`
  - `GEMINI_API_KEY`
  - `PREPFORD_GEMINI_MODEL` (optional override; default in code is `gemini-3-flash-preview` — ensure not pinned to deprecated `gemini-2.5-flash`)
- **Backend & Origin Configuration:**
  - `SKEW_LINE_ACTIVE_BACKEND` (`"dotnet"` is authoritative for PrepFord-N; if unset or non-dotnet in production, `FrontendDataService` may fall back or behave differently — verify in Vercel env)
  - `SKEW_LINE_DOTNET_BASE_URL` (must be HTTPS in `NODE_ENV=production`)
  - `SKEW_LINE_APP_DOMAIN` (`https://www.prepford.com` for production)
  - `SKEW_LINE_GOOGLE_CLIENT_ID` (if Google OAuth is enabled)
- **Browser-safe values explicitly exposed in `next.config.ts` `env`:**
  - `SKEW_LINE_APP_VERSION`, `SKEW_LINE_APP_DOMAIN`, `SKEW_LINE_APP_CANONICALLINK`, `SKEW_LINE_SUPPORT_EMAIL`, `SKEW_LINE_DEVELOPER_NAME`, `SKEW_LINE_ACTIVE_BACKEND`, `SKEW_LINE_GOOGLE_CLIENT_ID`
- **Dev-only flags (must NOT be enabled in production):**
  - `NEXT_PUBLIC_ENABLE_DEV_AUTH` (must remain unset / `false` in production)

---

## 3. Pre-Push / Pre-Deploy Action Required

Before pushing or deploying, the infrastructure/project owner must confirm in the **Vercel Dashboard**:
1. Which GitHub repository (`rhenisstate-stack/PrepFord` vs `de-scientist/PrepFord-N`) and branch (`main`) triggers production deployments for `www.prepford.com`.
2. That `SKEW_LINE_ACTIVE_BACKEND=dotnet`, `SKEW_LINE_DOTNET_BASE_URL`, `SKEW_LINE_APP_KEY`, `GEMINI_API_KEY`, and `NODE_ENV=production` are configured on the Production environment in Vercel.
