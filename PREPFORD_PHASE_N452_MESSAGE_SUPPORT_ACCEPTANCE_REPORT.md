# PREPFORD — PHASE N.4.5.2 MESSAGE SUPPORT ACCEPTANCE REPORT

- **Scope:** Stage H — Live authenticated Message Support flow from RN and PN dashboards + public support verification.
- **Environment:** Local production build (`http://localhost:3097`) connected to `https://explicitbackend.com`.
- **Test Account Category:** RN Free, PN Free.

## Exact Procedure
1. In RN Free: navigated to `/dashboards/nclex-rn/vista/support` and `/dashboards/nclex-rn/vista/pages/support`. Verified branding, loaded existing messages (`GET /api/auth/support/message?fetchtype=relative&dynamicItems=20`), and submitted a benign test message.
2. In PN Free: navigated to `/dashboards/nclex-pn/vista/support` and `/dashboards/nclex-pn/vista/pages/support`. Verified branding, loaded existing messages, and submitted `"Phase N.4.5.2 PN QA verification test - please ignore"`.

## Expected Result
- PrepFord branding, existing thread loads with `200`, and `POST /api/auth/support/message` succeeds with `200` and renders confirmation.

## Actual Result
- **PN Free (`/dashboards/nclex-pn/vista/support`):** **PASS.**
  - `GET /api/auth/support/message?fetchtype=relative&dynamicItems=20` -> `200`.
  - `POST /api/auth/support/message` -> `200` `{"success":true,"message":"Submitted Successfully — Our Team Will Reach Out Shortly ⚓","data":null}`, and the sent message rendered in the conversation thread.
- **RN Free (`/dashboards/nclex-rn/vista/support`):** **PARTIAL / TRANSIENT FAILURE.**
  - `GET /api/auth/support/message?fetchtype=relative&dynamicItems=20` -> `200` (existing thread loaded).
  - `POST /api/auth/support/message` -> **HTTP `500`** `{"error":"fetch failed"}`, UI showed `"Failed • fetch failed Retry"`.
- **Help & Support pages (`/vista/pages/support`):** Both RN and PN loaded `200` with PrepFord NCLEX branding.

## Evidence
- PN `POST /api/auth/support/message` `200` response.
- RN `POST /api/auth/support/message` `500` `{"error":"fetch failed"}` response.

## Status
**PARTIAL PASS** (PN live submission: Pass; RN live submission: Failed with transient upstream `500 fetch failed`).

## Defect References
- `N452-DEF-15`: Intermittent upstream `fetch failed` (`500`) from `https://explicitbackend.com` on `POST /api/auth/support/message` during RN session.

## Remediation
No code change required in BFF (`src/app/api/auth/support/message/route.ts` accurately forwards and surfaces upstream errors).

## Outstanding Dependencies
Stabilize `https://explicitbackend.com` connectivity/uptime and re-verify RN support submission.
