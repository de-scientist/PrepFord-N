# PREPFORD-N — PHASE N.3 ROLLBACK PLAN

**Date:** 2026-12-18  
**Production URL:** `https://www.prepford.com`  
**Hosting Provider:** Vercel (`Server: Vercel`, `X-Vercel-Id: cpt1::...`)

---

## 1. Current Known-Good / Baseline Deployment

- **Remote Git Baseline:** `ba2910a46ba4c5316bd05807dc3617cd0bfca1ce` (`origin/main` and `upstream/main`).
- **Live Production Deployment:** Currently serving a pre-Phase-N build on Vercel (exact Vercel Deployment ID and source commit SHA are not exposed in public HTTP headers and must be recorded from the Vercel Dashboard before triggering a new production deployment).

---

## 2. Rollback Mechanism & Procedure

### Primary Rollback (Vercel Instant Rollback — Non-Destructive)
1. Open the Vercel Dashboard for the `www.prepford.com` project -> **Deployments**.
2. Record the current pre-release Production Deployment ID before pushing/deploying.
3. If the new production deployment exhibits a critical regression:
   - Use **Vercel Instant Rollback** (or **Promote to Production** on the previous known-good deployment ID).
   - This immediately restores the previous immutable production build and serverless functions without rewriting Git history (`no git reset`, `no git revert --force`).

### Secondary Git Recovery (If Source Fix / Revert Commit Is Needed)
- Create a forward `git revert <commit>` commit on `main` and push to the production-connected remote, rather than rewriting history.

---

## 3. Compatibility & Risk Assessment

- **Database Migrations:** None in this frontend/BFF release candidate (no schema migrations or irreversible backend changes in Phase N/N.1/N.2).
- **Environment Variable Changes:** None planned. Do not alter Vercel environment variables during release unless separately authorized.
- **Release Risk Note:** Because `vercel` CLI is not installed locally and exact Vercel project linkage (`origin` vs `upstream`) is unverified locally, **recording the current Vercel Deployment ID in the Vercel Dashboard prior to push/deploy is mandatory** so Instant Rollback is immediately actionable.

---

## 4. Post-Rollback Verification

If rollback is executed, verify:
1. `https://www.prepford.com/auth/login` returns `200 OK`.
2. `https://www.prepford.com/pages/seek?q=nclex` returns `200 OK`.
3. `https://www.prepford.com/dashboards/nclex-rn` and `/dashboards/nclex-pn` load without `500` errors.
4. Vercel Deployment status shows the restored deployment as **Current**.
