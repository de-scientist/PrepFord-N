# PREPFORD-N — PHASE J: REGRESSION AND SECURITY TEST REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Date (UTC):** `2026-12-02`
- **Fixture Policy:** Strictly mocked / synthetic non-production fixtures (`@prepford.test`). Zero real learner records, zero live production authentication, zero authenticated browser QA without approved non-production credentials.

---

## 1. Executed Command Results (All Exit Code 0)

| # | Verification Command | Exit Code | Outcome | Key Result |
|---|---|---|---|---|
| 1 | `npx tsx --import ./tests/register-server-only.mjs --test tests/phase-j-read-endpoint-security.test.ts` | `0` | **PASS** | `10/10` Phase J security tests passed (`1059ms`) |
| 2 | `npm test` | `0` | **PASS** | `74/74` total automated tests passed (`0` failures, `2909ms`) |
| 3 | `npx tsc --noEmit` | `0` | **PASS** | `0` TypeScript errors |
| 4 | `npm run lint` | `0` | **PASS** | `✔ No ESLint warnings or errors` |
| 5 | `git diff --check` | `0` | **PASS** | Clean (zero whitespace/conflict markers) |
| 6 | `npm run build` | `0` | **PASS** | `✓ Compiled successfully in 2.2min`, `436/436` pages generated |

---

## 2. Phase J Security Test Coverage Matrix (`tests/phase-j-read-endpoint-security.test.ts`)

| Test ID | Target Control | Verified Assertions | Result |
|---|---|---|---|
| `PKG-01` | `subscription/package/route.ts` `GET` | Anonymous request rejected (`401`); invalid/expired session (`302` restoration redirect) rejected (`401`); protected backend never contacted. | **PASS** |
| `PKG-02` | `subscription/package/route.ts` `GET` | Valid learner receives only own package; Learner B's package excluded; `systemUsers[]` pruned to verified learner only; unowned records on `fetchtype=absolute` fail closed; `userId`/`email` query overrides stripped; `redirect: "manual"` enforced. | **PASS** |
| `PKG-03` | `subscription/package/route.ts` `POST` | Anonymous checkout initiation rejected (`401`); valid authenticated learner checkout preserved (`200`). | **PASS** |
| `ITEM-01` | `subscription/item/route.ts` `GET`/`POST` | Public NCLEX-RN plan catalogue remains anonymously accessible (`200`); non-NCLEX (`HESI A2`) filtered out; anonymous `POST` mutation rejected (`401`). | **PASS** |
| `RES-01` | `assessment/result/route.ts` `GET` | `fetchtype=absolute` `users[]` groups filtered to verified learner only (`totalUsers: 1`); Learner B (`userId: 99`) excluded; RN learner sees only `NCLEX_RN` results; cross-pathway PN request rejected (`403`); spoofed `userId`/`learnerId` params stripped. | **PASS** |
| `RES-02` | `assessment/result/route.ts` `GET` | Backend `302` restoration redirect intercepted via `redirect: "manual"` and rejected fail-closed (`401`). | **PASS** |
| `ADJ-01` | `assessment/exam/route.ts` `GET` | Anonymous `fetchtype=live` and `fetchtype=diy` rejected (`401`); public catalogue `fetchtype=distinct` preserved (`200`). | **PASS** |
| `ADJ-02` | `users/user/route.ts` `GET` | Anonymous `fetchtype=current` rejected (`401`); authenticated learner `fetchtype=current` accepted (`200`); ordinary learner `fetchtype=absolute` directory listing rejected (`403`). | **PASS** |
| `HTTPS-J-01` | `backendTransport.ts` | Production guard accepts `https://explicitbackend.com`, rejects `http://explicitbackend.com`, `http://108.61.9.189:8008`, and empty config with zero fallback. | **PASS** |
| `LOG-J-01` | Hardened BFF read routes | Captured `console.log`/`console.error` output contains zero `x-casto-line`, `x-casto-badge`, learner emails, phone numbers, or M-Pesa receipt IDs. | **PASS** |

---

## 3. Evidence Boundaries

- **Automated Test Evidence:** All `74/74` local unit/BFF tests and production build checks are directly verified with exit code `0`.
- **Unexecuted Live Checks:** Live authenticated browser QA (`npm run qa:browser`) and live cross-learner probes against `https://explicitbackend.com` remain **BLOCKED BY CREDENTIALS** (no approved non-production QA accounts supplied).
