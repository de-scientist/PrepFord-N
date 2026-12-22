# PREPFORD — PHASE N.4.5.2 QLEX BRANDING AUDIT

**Date:** 2026-12-22  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`

---

## 1. Audit Scope & Search Method

Repository-wide case-insensitive search (`git grep -in "qlex"`) across `src/`, `public/`, `tests/`, and configuration files, plus filename scan of `public/` and `src/`.

## 2. Classification of Matches Found

| Classification | Count | Locations |
|---|---|---|
| **1. User-facing Qlex branding** | 4 | `src/app/dashboards/ati-teas/includes/footer/Footer.tsx:56`, `src/app/dashboards/hesi-a2/includes/footer/Footer.tsx:56`, `src/app/dashboards/lpn-nursing/includes/footer/Footer.tsx:56`, `src/app/dashboards/rn-nursing/includes/footer/Footer.tsx:56` (`Qlex Nursing`) |
| **2. Legacy asset or image** | 0 | None found in `public/` or `src/` |
| **3. Internal code identifier** | 1 file | `src/lib/lexmacasto/qlexSessionBridge.ts` (internal session bridge module, not user-facing) |
| **4. Backend integration identifier** | 0 | None |
| **5. Historical documentation / audit reports** | Retained untouched | Historical `PREPFORD_N_*.md`, `PREPFORD_PHASE_*.md`, `audit_reports/*` |
| **6. False positive** | 1 | `src/lib/api/api/api.ts:125` (`SqlException` regex substring) |
| **7. Test assertions** | 1 file | `tests/phase-k3-brand-and-rc.test.ts` (asserts zero Qlex color contamination) |
