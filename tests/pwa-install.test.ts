import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import manifest from "../src/app/manifest";
import {
  createPwaInstallScheduler,
  DISMISS_MS,
  PERMANENT_DISMISSAL_KEY,
  POPUP_RECURRENCE_INTERVAL_MS,
  POPUP_VISIBLE_DURATION_MS,
  SNOOZE_MS,
} from "../src/components/pwa/pwa-install-scheduler";
import { isRouteEligibleForInstallPrompt } from "../src/components/pwa/PwaInstallProvider";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

test("PWA manifest exposes PrepFord standalone metadata and valid icons", () => {
  const m = manifest();
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "/");
  assert.equal(m.theme_color, "#142B4A");
  assert.ok(Array.isArray(m.icons) && m.icons.length >= 4);
  for (const icon of m.icons) {
    const rel = icon.src.replace(/^\//, "");
    assert.ok(
      fs.existsSync(path.join(process.cwd(), "public", rel)),
      `Missing icon ${rel}`
    );
  }
});

test("PWA service worker exists and never caches /api/, /auth/, /dashboards/, or exam routes", () => {
  const sw = fs.readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8");
  assert.ok(sw.includes("prepford-shell-v1"));
  assert.ok(sw.includes('url.pathname.startsWith("/api/")'));
  assert.ok(sw.includes('url.pathname.startsWith("/auth/")'));
  assert.ok(sw.includes('url.pathname.startsWith("/dashboards/")'));
  assert.ok(sw.includes('url.pathname.includes("/vista/exam")'));
});

test("PWA install scheduler preserves QuizNurse cadence, snooze, and permanent dismissal", () => {
  const storage = createMemoryStorage();
  let nowMs = 1_000_000;
  const visibilityEvents: boolean[] = [];

  const scheduler = createPwaInstallScheduler({
    storage,
    isInstalled: () => false,
    onVisibilityChange: (v) => visibilityEvents.push(v),
    now: () => nowMs,
  });

  scheduler.start();
  assert.equal(scheduler.getState().visible, true);
  assert.equal(scheduler.getState().visibleUntil, nowMs + POPUP_VISIBLE_DURATION_MS);

  scheduler.snooze(SNOOZE_MS);
  assert.equal(scheduler.getState().visible, false);
  nowMs += 1_000;
  scheduler.start();
  assert.equal(scheduler.getState().visible, false);

  scheduler.dismissPermanently();
  assert.ok(storage.getItem(PERMANENT_DISMISSAL_KEY));
  assert.equal(scheduler.getState().permanentlyDismissed, true);
  assert.equal(POPUP_RECURRENCE_INTERVAL_MS, 600_000);
  assert.equal(DISMISS_MS, 30 * 24 * 60 * 60 * 1000);
  scheduler.destroy();
});

test("PWA install prompt suppresses contextual popup on /auth and live /vista/exam routes", () => {
  assert.equal(isRouteEligibleForInstallPrompt("/"), true);
  assert.equal(isRouteEligibleForInstallPrompt("/dashboards/nclex-rn"), true);
  assert.equal(isRouteEligibleForInstallPrompt("/auth/login"), false);
  assert.equal(
    isRouteEligibleForInstallPrompt("/web/nclex-rn/vista/exam/generic"),
    false
  );
});
