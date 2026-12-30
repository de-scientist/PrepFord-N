# PrepFord Phase N.5.1-T — Production Route Acceptance

**Objective:** Verify the 5 core public routes and 10 N.5 learning ecosystem routes on `https://www.prepford.com`.

## Starting Baseline
- Approved N.5 routes are implemented and built locally (`498/498` static pages in `npm run build`), while prior Phase N.5.1-S observed all 10 N.5 routes returning HTTP `404` on `https://www.prepford.com`.

## Actual Execution
Executed direct HTTP probes (`Invoke-WebRequest -MaximumRedirection 0`) against `https://www.prepford.com` for all 5 core routes and all 10 N.5 routes, plus browser checks via `qa:browser` and `qa:matrix`.

## Evidence
### Core Public Routes (Live Production)
| Route | HTTP Status | Qualification |
|---|---|---|
| `/` | `200` | Public production verified (stale pre-N.5 build) |
| `/nclex-rn` | `200` | Public production verified (`NCLEX-RN-HUB-01` pass) |
| `/nclex-pn` | `200` | Public production verified (`NCLEX-PN-HUB-01` pass) |
| `/dashboards/nclex-rn` | `200` | HTTP `200` only; `RN-DASH-01` fails waiting for `[data-pathway="NCLEX_RN"]` on stale prod |
| `/dashboards/nclex-pn` | `200` | HTTP `200` only; `PN-DASH-01` fails waiting for `[data-pathway="NCLEX_PN"]` on stale prod |

### Ten N.5 Learning Ecosystem Routes (Live Production)
| Feature | RN Route | RN Status | PN Route | PN Status |
|---|---|---|---|---|
| Cheat Sheets | `/dashboards/nclex-rn/vista/study/cheat-sheets` | `404` | `/dashboards/nclex-pn/vista/study/cheat-sheets` | `404` |
| Study Schedule | `/dashboards/nclex-rn/vista/study/schedule` | `404` | `/dashboards/nclex-pn/vista/study/schedule` | `404` |
| Question of the Day | `/dashboards/nclex-rn/vista/study/question-of-the-day` | `404` | `/dashboards/nclex-pn/vista/study/question-of-the-day` | `404` |
| Case Studies | `/dashboards/nclex-rn/vista/study/case-studies` | `404` | `/dashboards/nclex-pn/vista/study/case-studies` | `404` |
| Study by Question Type | `/dashboards/nclex-rn/vista/study/question-types` | `404` | `/dashboards/nclex-pn/vista/study/question-types` | `404` |

## Status
**BLOCKED / FAIL** on live production — All 10 N.5 routes return HTTP `404` because `https://www.prepford.com` has not been deployed with `23bb413c252f3f47728207c8683182aaff05f1fd`.

## Remaining Limitations
- Interactive content and pathway verification for all 10 N.5 routes on live production cannot run until `23bb413c252f3f47728207c8683182aaff05f1fd` is deployed.

## Relevant Identifiers
- Approved release SHA: `23bb413c252f3f47728207c8683182aaff05f1fd`

## Responsible Owner
- **Vercel Project Operator** (deployment) -> **Release QA Engineer** (post-deploy live verification).
