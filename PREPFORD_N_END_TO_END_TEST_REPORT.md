# PREPFORD-N — END-TO-END TEST REPORT

---

## 1. Evidence Classification

| Evidence Type | Scope | Result |
|---|---|---|
| **Unit & Mocked BFF Integration (`npm test`)** | All test files under `tests/*.test.ts` including new `tests/complete-learner-journey-integration.test.ts` (`LJ-01`..`LJ-06`) | **155 / 155 Passed** (0 failed, 0 skipped) |
| **Safe Live Transport Probes** | Read-only `GET` requests to `https://explicitbackend.com/api/castoline/*` with `x-site-*` headers | Verified `200 OK` on public catalogues (`packages`, `items`, `programs`, `subjects`, `contents`, `assessments`, `exams`, `sections`, `questions`), `401` on `/system/user/list/current` and `/users/forum/spaces`, `400` on missing required params |
| **Authenticated Live End-to-End** | Full RN & PN account registration -> exam attempt -> answer submission -> scoring -> results retrieval | **Blocked / Not Executed** (no authorized live learner test credentials in environment; destructive/mutating probes prohibited) |

---

## 2. New Integration Tests Added (`tests/complete-learner-journey-integration.test.ts`)

- `LJ-01`: `/api/auth/session` calls `/api/castoline/system/user/list/current` and normalizes `.NET` `data` envelope.
- `LJ-02`: Password and social recovery map `request|verify|reset` to `/api/castoline/strata/support/{password|social}/{store|update|delete}`.
- `LJ-03`: Content BFF routes (`/document`, `/cognition`) forward to `/api/castoline/nexus/contents/*`.
- `LJ-04`: Exam creation (`POST /api/nexus/strata/assessment/exam`) enforces admin auth and forwards to `/api/castoline/strata/assessment/exams/assessment/store`.
- `LJ-05`: Support message BFF (`/api/auth/support/message`) enforces learner session, valid `fetchtype`, and blocks `DELETE` (`405`).
- `LJ-06`: Community BFF (`/api/community`) discloses `/api/castoline/users/forum/*` as `CONTRACT_UNVERIFIED`.
