# PrepFord Phase N.5.1-S — Message Support Destination

**Phase:** N.5.1-S  
**Status:** **BLOCKED** (`PREPFORD_QA_SUPPORT_DESTINATION` missing)

---

## 1. Configuration Inspection

- `tests/qa/qa-config.ts` defines `QA_SUPPORT_DESTINATION_VAR = "PREPFORD_QA_SUPPORT_DESTINATION"` and requires a valid non-placeholder email address.
- `tests/qa/authenticated-acceptance.spec.ts` (`E8-SUPPORT`) blocks live Message Support submission unless `PREPFORD_QA_SUPPORT_DESTINATION` is configured and `rn_free` authentication is available.
- `npm run qa:preflight` reported `[BLOCKED] CFG-SUPPORT-DEST: Missing environment variable: PREPFORD_QA_SUPPORT_DESTINATION`.

---

## 2. Administrator Action Required

1. Authorize a safe, non-customer QA support destination email address.
2. Provide `PREPFORD_QA_SUPPORT_DESTINATION` via approved secret management or local shell environment (do not expose the address in reports or commits).
3. Ensure an authorized mechanism exists to confirm actual email/ticket delivery at that destination after `npm run qa:auth` submits the controlled QA request.
