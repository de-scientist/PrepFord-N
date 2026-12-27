# PrepFord Phase N.5.1-R — Vercel Production Deployment

**Phase:** N.5.1-R  
**Target Source SHA:** `23bb413c252f3f47728207c8683182aaff05f1fd` (`origin/main`)  
**Production Domain:** `https://www.prepford.com`  
**Deployment Status:** **PENDING** (Authorized operator action required; no Vercel CLI, linked `.vercel/` project, or Vercel dashboard/API credentials available in this environment)

---

## 1. Environment & Deployment Capability Inspection

| Capability Check | Result | Evidence |
|---|---|---|
| `vercel` CLI installed | Not available | `Get-Command vercel -ErrorAction SilentlyContinue` returned empty |
| Local `.vercel/` link | Not present | `Test-Path .vercel` returned `False` |
| Vercel Dashboard / API token | Not available | No authorized Vercel integration or credentials in environment |
| Production deployment permission | Not available | Cannot trigger, inspect, or promote Vercel deployments from this environment |

---

## 2. Independent Live Production State Verification

Direct HTTP GET/HEAD probes against `https://www.prepford.com` confirm that public production is **still serving a pre-N.5 deployment**:

- `https://www.prepford.com/` → `200`
- `https://www.prepford.com/nclex-rn` → `200`
- `https://www.prepford.com/nclex-pn` → `200`
- All 10 Phase N.5 learning ecosystem routes under `/dashboards/nclex-{rn,pn}/vista/study/*` returned **HTTP 404**:
  - `https://www.prepford.com/dashboards/nclex-rn/vista/study/cheat-sheets` → `404`
  - `https://www.prepford.com/dashboards/nclex-pn/vista/study/cheat-sheets` → `404`
  - `https://www.prepford.com/dashboards/nclex-rn/vista/study/schedule` → `404`
  - `https://www.prepford.com/dashboards/nclex-pn/vista/study/schedule` → `404`
  - `https://www.prepford.com/dashboards/nclex-rn/vista/study/question-of-the-day` → `404`
  - `https://www.prepford.com/dashboards/nclex-pn/vista/study/question-of-the-day` → `404`
  - `https://www.prepford.com/dashboards/nclex-rn/vista/study/case-studies` → `404`
  - `https://www.prepford.com/dashboards/nclex-pn/vista/study/case-studies` → `404`
  - `https://www.prepford.com/dashboards/nclex-rn/vista/study/question-types` → `404`
  - `https://www.prepford.com/dashboards/nclex-pn/vista/study/question-types` → `404`
- Additionally, `qa:browser` against `https://www.prepford.com/dashboards/nclex-rn` and `/dashboards/nclex-pn` timed out waiting for `[data-pathway="NCLEX_RN"]` / `[data-pathway="NCLEX_PN"]`, and `qa:browser` flashcard tests timed out waiting for `Reveal Answer`, confirming the live site does not yet serve commit `23bb413c252f3f47728207c8683182aaff05f1fd`.

---

## 3. Authorized Operator Handoff Instructions

To deploy the approved Phase N.5 source to production:

1. Open the authorized **PrepFord** Vercel project in the Vercel Dashboard.
2. Inspect the **Production** deployment history and connected Git repository (`de-scientist/PrepFord-N`, branch `main`).
3. Locate or trigger the deployment associated with exact commit SHA `23bb413c252f3f47728207c8683182aaff05f1fd`.
4. Confirm the project, production branch (`main`), build configuration, and production domain (`https://www.prepford.com`).
5. Deploy or promote that exact approved commit (`23bb413c252f3f47728207c8683182aaff05f1fd`) — do **not** promote an unrelated preview deployment or different branch.
6. Wait for the production deployment to report **Ready**.
7. Confirm `https://www.prepford.com` resolves to that deployment.
8. Return the **Deployment URL**, **Deployment ID**, **Commit SHA**, and **Deployment Status** for independent live acceptance verification.
