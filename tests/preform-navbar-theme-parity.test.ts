import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const fileExists = (rel: string) => fs.existsSync(path.join(root, rel));
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

test("Navbar parity: PREform navigation structure and All Nursing Courses exclusion", () => {
  const navbar = read("src/app/(web)/includes/navbar/index.tsx");

  // Required top-level groups
  assert.match(navbar, /id:\s*'nursing'/);
  assert.match(navbar, /id:\s*'study-guide'/);
  assert.match(navbar, /id:\s*'products'/);
  assert.match(navbar, /id:\s*'more'/);

  // NCLEX-RN and NCLEX-PN must be present
  assert.match(navbar, /href:\s*'\/nclex-rn'/);
  assert.match(navbar, /href:\s*'\/nclex-pn'/);

  // All Nursing Courses must be completely excluded
  assert.equal(navbar.includes("All Nursing Courses"), false);

  // No placeholder href="#" links
  assert.equal(navbar.includes('href="#"'), false);
  assert.equal(navbar.includes("href='#'"), false);

  // Keyboard & accessibility controls
  assert.match(navbar, /aria-label="Main Navigation"/);
  assert.match(navbar, /aria-label="Mobile navigation"/);
  assert.match(navbar, /event\.key === 'Escape'/);
  assert.match(navbar, /data-testid="mobile-navigation-drawer"/);
});

test("Theme parity: Light, Dark, and System modes across root, context, toggle, and workspace", () => {
  const panelTheme = read("src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx");
  const toggle = read("src/components/common/ThemeToggleButton.tsx");
  const rootLayout = read("src/app/layout.tsx");
  const workspaceNav = read("src/components/dashboards/learner/PrepFordWorkspaceNav.tsx");

  // PanelThemeContext supports system preference listener and resolvedTheme
  assert.match(panelTheme, /prefers-color-scheme: dark/);
  assert.match(panelTheme, /addEventListener\("change"/);
  assert.match(panelTheme, /resolvedTheme/);

  // ThemeToggleButton exposes Light, Dark, and System options
  assert.match(toggle, /data-testid="theme-toggle-button"/);
  assert.match(toggle, /data-testid=\{`theme-option-\$\{value\}`\}/);
  assert.match(toggle, /value:\s*"light"/);
  assert.match(toggle, /value:\s*"dark"/);
  assert.match(toggle, /value:\s*"system"/);
  assert.match(toggle, /role="menuitemradio"/);

  // Root layout pre-hydration script handles system mode
  assert.match(rootLayout, /g==='system'/);
  assert.match(rootLayout, /prefers-color-scheme: dark/);

  // Learner workspace nav includes ThemeToggleButton
  assert.match(workspaceNav, /ThemeToggleButton/);
});

test("Transferred PREform public features and clean rewrites exist", () => {
  assert.equal(fileExists("src/app/(web)/study-guide/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/study-guide/page-client.tsx"), true);
  assert.equal(fileExists("src/app/(web)/study-guide/[category]/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/study-guide/[category]/page-client.tsx"), true);
  assert.equal(fileExists("src/app/(web)/study-guide/[category]/[subject]/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/study-guide/[category]/[subject]/page-client.tsx"), true);
  assert.equal(fileExists("src/app/(web)/features/page.tsx"), true);
  assert.equal(fileExists("src/app/(web)/features/page-client.tsx"), true);
  assert.equal(fileExists("src/app/(web)/educators/page.tsx"), true);

  const nextConfig = read("next.config.ts");
  assert.equal(nextConfig.includes('source: "/study-guide"'), false);
  assert.match(nextConfig, /source:\s*"\/blog"/);
  assert.match(nextConfig, /source:\s*"\/privacy-policy"/);
  assert.match(nextConfig, /source:\s*"\/terms-and-conditions"/);
});
