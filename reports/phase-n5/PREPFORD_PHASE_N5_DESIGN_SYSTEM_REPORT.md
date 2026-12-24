# PREPFORD PHASE N.5 — DESIGN SYSTEM REPORT

## 1. Visual Tokens & Palette

Preserved and aligned with `src/app/globals.css` (`--pf-deep-teal`, `--pf-dark-blue-green`, `--pf-light-bg`, `--pf-warm-neutral`, `--pf-soft-teal`, `--pf-gold`):

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| Primary Teal | `#0A6265` | `#14B8A6` | Primary CTAs, active tabs, progress accents |
| Deep Blue-Green | `#193B42` | `#E2F1EF` | Headings, primary clinical ink |
| Light Background | `#F1F6F4` | `#0B1220` | Soft surface panels, filter bars |
| Warm Neutral | `#F5EDE2` | `#262018` | Clinical alerts, takeaways, mode/feature callouts |
| Soft Teal | `#D6E9E3` | `#12363A` | Card borders, eyebrow badges |
| Gold Accent | `#C58B43` | `#D4A72C` | High-yield badges, subscribed indicators |

## 2. Shared Learner Design System Components

Created in `src/components/learner/PrepFordDesignSystem.tsx` and `src/components/assessments/PrepFordAssessmentCard.tsx`:

- `PrepFordPageHeader`: Consistent breadcrumb trail, eyebrow badge, H1 title, subtitle, and action slot.
- `PrepFordStatTile`: Accessible KPI tile with semantic tone variants (`teal`, `navy`, `gold`, `neutral`).
- `PrepFordSubjectCard`: Reusable subject card with non-nested primary/secondary links, optional real question/resource counts, and mastery progress bar (omitting unavailable metrics without fabrication).
- `PrepFordAssessmentCard`: Unified assessment card with direct `Exam`, `Tutor`, and `Review` mode selection, compatibility enforcement, and accessible `radiogroup` semantics.

## 3. Accessibility & Responsive Standards

- Keyboard focus rings (`focus-visible:ring-2 focus-visible:ring-[#0A6265]`) across interactive controls.
- Distinct primary and secondary links on cards (no nested clickable elements).
- Responsive grids (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) tested for zero horizontal overflow.
