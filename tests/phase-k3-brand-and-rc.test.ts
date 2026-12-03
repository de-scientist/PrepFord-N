import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("Phase K.3 (BRAND-K3-01): globals.css defines verified PREform light and dark design tokens", () => {
  const css = readSrc("src/app/globals.css");

  // Verified PREform Light tokens
  assert.match(css, /--background:\s*#F8FAFC/i, "Light --background must match PREform #F8FAFC");
  assert.match(css, /--foreground:\s*#142B4A/i, "Light --foreground must match PREform #142B4A");
  assert.match(css, /--card:\s*#FFFFFF/i, "Light --card must match PREform #FFFFFF");
  assert.match(css, /--primary:\s*#142B4A/i, "Light --primary must match PREform #142B4A");
  assert.match(css, /--secondary:\s*#0F766E/i, "Light --secondary must match PREform #0F766E");
  assert.match(css, /--muted:\s*#F1F5F9/i, "Light --muted must match PREform #F1F5F9");
  assert.match(css, /--muted-foreground:\s*#475569/i, "Light --muted-foreground must match PREform #475569");
  assert.match(css, /--border:\s*#E2E8F0/i, "Light --border must match PREform #E2E8F0");
  assert.match(css, /--gold:\s*#D4A72C/i, "Gold accent token must match PREform #D4A72C");
  assert.match(css, /--success:\s*#16A34A/i, "Success token must match PREform #16A34A");
  assert.match(css, /--warning:\s*#D97706/i, "Warning token must match PREform #D97706");
  assert.match(css, /--error:\s*#DC2626/i, "Error token must match PREform #DC2626");

  // Verified PREform Dark tokens
  assert.match(css, /--background:\s*#0B1220/i, "Dark --background must match PREform #0B1220");
  assert.match(css, /--card:\s*#142033/i, "Dark --card must match PREform #142033");
  assert.match(css, /--primary:\s*#60A5FA/i, "Dark --primary must match PREform #60A5FA");
  assert.match(css, /--secondary:\s*#14B8A6/i, "Dark --secondary must match PREform #14B8A6");
  assert.match(css, /--muted-foreground:\s*#CBD5E1/i, "Dark --muted-foreground must match PREform #CBD5E1");
  assert.match(css, /--border:\s*#334155/i, "Dark --border must match PREform #334155");

  // Tailwind v4 @theme inline exposure
  assert.match(css, /--color-primary:\s*var\(--primary\)/);
  assert.match(css, /--color-secondary:\s*var\(--secondary\)/);
  assert.match(css, /--color-card:\s*var\(--card\)/);
  assert.match(css, /--color-gold:\s*var\(--gold\)/);
});

test("Phase K.3 (BRAND-K3-02): Zero Qlex color contamination in active PrepFord learner components and theme context", () => {
  const checkedFiles = [
    "src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx",
    "src/lib/learner/clinicalPathway.ts",
    "src/components/dashboards/learner/FrontendDashboardHub.tsx",
    "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx",
    "src/components/dashboards/learner/LearnerDashboardView.tsx",
    "src/components/dashboards/learner/StudyHubView.tsx",
    "src/components/dashboards/learner/TrendChart.tsx",
    "src/components/analytics/AnalyticsCharts.tsx",
    "src/components/assessments/FrontendExamRunner.tsx",
    "src/components/study/StudyLibraryWorkspace.tsx",
    "src/components/auth/AuthSplitLayout.tsx",
    "src/components/auth/DevAuthQuickPanel.tsx",
    "src/app/(web)/Common/Breadcrumb.tsx",
    "src/app/(web)/components/sections/Contact.tsx",
  ];

  const qlexForbiddenHex =
    /#(BABBFF|4A6CF7|4F46E5|6366F1|C7FFF2|CEE4FF|E2DBFF|FFFCE6|FFECAD|E1F6E7|D6E4FF|F0EBFB)\b/i;

  for (const file of checkedFiles) {
    const content = readSrc(file);
    assert.doesNotMatch(
      content,
      qlexForbiddenHex,
      `Qlex-derived color hex must not appear in ${file}`
    );
  }
});

test("Phase K.3 (BRAND-K3-03): Root layout and manifest align with PREform light/dark theme colors", () => {
  const layout = readSrc("src/app/layout.tsx");
  const manifest = readSrc("src/app/manifest.ts");

  assert.match(layout, /color:\s*['"]#142B4A['"]/);
  assert.match(layout, /color:\s*['"]#0B1220['"]/);
  assert.match(manifest, /background_color:\s*["']#F8FAFC["']/);
  assert.match(manifest, /theme_color:\s*["']#142B4A["']/);
});
