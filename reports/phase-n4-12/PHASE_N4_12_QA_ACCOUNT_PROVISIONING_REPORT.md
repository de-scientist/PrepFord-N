# PHASE N.4.12 — QA ACCOUNT PROVISIONING REPORT

**Date:** 2026-12-23  
**Status:** **BLOCKED (Authorized QA Credentials Not Supplied)**

## 1. Environment & Configuration Inspection (A1)
- Inspected `.env.local` variable names only (no secret values printed or modified) and shell environment variables matching `QA` or `PREPFORD`.
- Inspected `.env.example` and `tests/browser-qa.spec.ts`.
- **Findings:**
  - `.env.example` and `tests/browser-qa.spec.ts` currently define only four credential variables: `PREPFORD_QA_RN_EMAIL`, `PREPFORD_QA_RN_PASSWORD`, `PREPFORD_QA_PN_EMAIL`, and `PREPFORD_QA_PN_PASSWORD` (plus `PREPFORD_QA_BASE_URL`).
  - No separate environment variables are defined in `.env.example` or `tests/browser-qa.spec.ts` to distinguish Free vs. Subscribed QA accounts (e.g., `PREPFORD_QA_RN_SUBSCRIBED_EMAIL` / `_PASSWORD` and `PREPFORD_QA_PN_SUBSCRIBED_EMAIL` / `_PASSWORD`).
  - None of `PREPFORD_QA_RN_EMAIL`, `PREPFORD_QA_RN_PASSWORD`, `PREPFORD_QA_PN_EMAIL`, `PREPFORD_QA_PN_PASSWORD`, or subscribed equivalents are present in `.env.local` or the shell environment.

## 2. Supported Account Registration & Subscription Model (A2)
- **Registration:** Handled via `/auth/register` -> `POST /api/auth/register` -> shared backend `POST /api/castoline/auth/register` (`src/app/api/auth/register/route.ts`), requiring `username`, `email`, `phone`, `password`/`pin`, `loginMethod`, `agree`, `dashboardName`, and `challenge`.
- **Login:** Handled via `/auth/login` -> `POST /api/auth/login` -> shared backend `POST /api/castoline/auth/login` (`src/app/api/auth/login/route.ts`).
- **Subscription Provisioning:** Managed by the shared backend (`explicitbackend.com`) via `/api/nexus/dominion/subscription/item` and `/api/nexus/dominion/subscription/package`. PrepFord does not own or modify backend subscription records.
- **Secure Setup Procedure for Authorized Operator:**
  1. Provision four isolated QA accounts in the shared backend: RN Free, RN Subscribed, PN Free, and PN Subscribed.
  2. Supply credentials via `.env.local` (never committed) or CI secrets, extending `tests/browser-qa.spec.ts` / CI secret mapping to separate Free and Subscribed credentials rather than overloading the four base variables.
  3. Confirm each account's pathway and subscription entitlement from the live `/api/auth/session` response rather than inferring from email labels.

## 3. Account Readiness Classification (A3)
| ID | Pathway | Account Tier | Configuration | Account Availability | Pathway Confirmed | Entitlement Confirmed | Readiness |
|---|---|---|---|---|---|---|---|
| B1 | NCLEX-RN | Free | Missing (`PREPFORD_QA_RN_EMAIL` / `_PASSWORD`) | Unconfirmed | Unconfirmed | Unconfirmed | **BLOCKED** |
| B2 | NCLEX-RN | Subscribed | Missing (no RN Subscribed QA vars/creds) | Unconfirmed | Unconfirmed | Unconfirmed | **BLOCKED** |
| B3 | NCLEX-PN | Free | Missing (`PREPFORD_QA_PN_EMAIL` / `_PASSWORD`) | Unconfirmed | Unconfirmed | Unconfirmed | **BLOCKED** |
| B4 | NCLEX-PN | Subscribed | Missing (no PN Subscribed QA vars/creds) | Unconfirmed | Unconfirmed | Unconfirmed | **BLOCKED** |
