# PrepFord Phase N.5.1-S — Vercel Access & Production Deployment

**Phase:** N.5.1-S  
**Target Source SHA:** `23bb413c252f3f47728207c8683182aaff05f1fd` (`origin/main`)  
**Production Domain:** `https://www.prepford.com`  
**Status:** **BLOCKED / PENDING** (Authorized Vercel operator action required)

---

## 1. Deployment Capability Discovery

| Check | Result | Observed Evidence |
|---|---|---|
| `vercel` CLI installed | Unavailable | `Get-Command vercel` / `vercel --version` failed (`CommandNotFoundException`) |
| `.vercel/` project link | Absent | `Test-Path .vercel` returned `False` |
| `VERCEL_TOKEN` / `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | Unset | All three environment variables evaluated to `False` |
| `gh` CLI | Unavailable | `Get-Command gh` returned empty |

No authorized Vercel CLI, linked project config, or API token is available in this execution environment.

---

## 2. Independent Live Production Verification

Live HTTP GET probes against `https://www.prepford.com` confirm production is **still serving a pre-N.5 deployment**:

- `GET https://www.prepford.com/` → `200` (`x-vercel-id=cpt1::7fk9n-1798349387493-a2a79bd5189e`)
- `GET https://www.prepford.com/nclex-rn` → `200`
- `GET https://www.prepford.com/nclex-pn` → `200`
- `GET https://www.prepford.com/dashboards/nclex-rn` → `200` (pre-N.5 markup; `[data-pathway="NCLEX_RN"]` absent)
- `GET https://www.prepford.com/dashboards/nclex-pn` → `200` (pre-N.5 markup; `[data-pathway="NCLEX_PN"]` absent)
- **All 10 Phase N.5 routes** (`/dashboards/nclex-{rn,pn}/vista/study/{cheat-sheets,schedule,question-of-the-day,case-studies,question-types}`) → **HTTP 404**.

---

## 3. Operator Handoff

- **Vercel Project:** Authorized PrepFord production project connected to `de-scientist/PrepFord-N`
- **Production Branch:** `main`
- **Approved Source SHA:** `23bb413c252f3f47728207c8683182aaff05f1fd` (do **not** deploy `feature/phase-n51r-production-release-closure`)
- **Expected Production Domain:** `https://www.prepford.com`
- **Required Operator Permissions:** Vercel Project Admin / Deployer access
- **Required Confirmation Evidence:**
  1. Deployment ID
  2. Deployment URL
  3. Source commit SHA (`23bb413c252f3f47728207c8683182aaff05f1fd`)
  4. Deployment status (`Ready`)
  5. Confirmation that `https://www.prepford.com` resolves to the deployment
