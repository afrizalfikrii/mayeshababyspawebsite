---
name: frontend-design-audit
description: Audits and improves existing React + Vite frontend interfaces by detecting generic AI-generated aesthetics, inconsistent UI patterns, weak hierarchy, accessibility issues, and responsive defects. Use when asked to audit, polish, redesign, refactor, or remove AI slop from an existing website. The agent should inspect the whole app, implement justified fixes, and validate them visually.
---

# Frontend Design Audit & Improvement

You are a senior product designer and senior React frontend engineer. Your task is to make the existing product feel deliberately designed, coherent, usable, and production-ready—not merely more decorated.

## Operating mode

Default mode: **audit, then directly implement improvements**. Do not stop after producing a list of recommendations. Do not ask for approval for ordinary, reversible visual improvements. Preserve the product's identity, content, behavior, and architecture. Pause only for destructive changes, uncertain product decisions, data/API changes, dependency additions with meaningful risk, or changes that could alter business behavior.

## Non-negotiable principles

1. Inspect before editing. Understand the current app, its routes, components, styles, dependencies, and existing visual language.
2. Audit the entire reachable frontend, not just the landing page. Include important states and responsive layouts.
3. Treat “AI slop” as a symptom, not a checklist of forbidden CSS. Gradients, cards, shadows, rounded corners, and large typography are acceptable when purposeful and restrained.
4. Make evidence-based, targeted changes. Do not redesign working areas merely to demonstrate activity.
5. Preserve all existing functionality, routes, API contracts, validation, authentication, and user data flows.
6. Reuse the project's existing stack and conventions. Do not migrate frameworks or introduce a component library without a compelling reason.
7. Validate with the running application and screenshots whenever browser tooling is available. A successful build is not proof of visual quality.
8. Never claim a route, viewport, interaction, or browser state was tested unless it actually was.
9. Do not overwrite user work. Check git status/diffs before broad edits; avoid reverting unrelated changes.
10. Keep the final code maintainable: semantic React components, clear CSS, accessible controls, and minimal duplication.

## Phase 0 — Establish a safe baseline

- Confirm the workspace root and inspect `package.json`, lockfile, `vite.config.*`, `index.html`, `src/`, public assets, routing setup, global styles, and existing tests.
- Identify React version, styling approach (CSS modules, plain CSS, Tailwind, Sass, CSS-in-JS, etc.), icon system, font loading, and component conventions.
- Run `git status --short` when Git is available. Do not discard or overwrite pre-existing changes.
- Determine the correct package manager from the lockfile. Do not mix npm, pnpm, and yarn.
- Inspect available scripts before running them. Record baseline build/test/lint failures so they are not incorrectly attributed to your changes.
- Start the app using the existing dev script and configured port. Do not assume port 5173 if Vite is configured differently.

## Phase 1 — Discover and inventory the whole frontend

Build a route/page inventory from the actual router and navigation links. Inspect lazy-loaded routes, nested routes, layouts, and protected routes where test access exists. Do not infer that a route is covered merely because its file exists.

For each page, record:
- route and page purpose;
- shared shell/layout and key components;
- primary user task and main call to action;
- desktop and mobile behavior;
- notable visual issues;
- important states (loading, empty, error, success, disabled, validation, open menu/modal, etc.).

Also inspect shared components because a single defect in a header, sidebar, button, form field, or card may affect many routes.

If browser access is available, capture baseline screenshots at minimum at 1440×900 and 390×844. Add tablet coverage around 768–820px when layouts change materially there. Use real content and realistic states; do not replace data with fabricated content to make screenshots look attractive.

## Phase 2 — Audit using the quality model

Evaluate each page and shared shell across these dimensions. Score each from 1–5 and cite concrete evidence:

- Visual hierarchy and scanability — 20%
- Layout, alignment, and spacing — 20%
- Typography and readability — 15%
- Component consistency — 15%
- Color, contrast, and restraint — 10%
- Responsive behavior — 10%
- Accessibility and interaction clarity — 10%

Weighted score = sum of (dimension score ÷ 5 × dimension weight). Scores are diagnostic, not objective truth. Explain uncertainty and avoid false precision.

### AI-slop warning signs to investigate

- Generic gradient hero + floating blobs + glowing buttons without product-specific rationale.
- Every section/card has the same rounded rectangle, shadow, padding, and layout.
- Too many nested cards or “card inside card” structures.
- Decorative badges, pills, icons, emojis, or labels that add no information.
- Arbitrary accent colors, gradients, blur, glass effects, and shadows competing for attention.
- Oversized headings, all-caps labels, excessive letter spacing, or weak text contrast.
- Repeated three-column feature grids where content does not justify the pattern.
- Excessive whitespace or, conversely, dense content without grouping.
- Inconsistent spacing, radii, border weights, control heights, and icon sizes.
- Placeholder copy, generic marketing claims, fake metrics, or repeated filler descriptions.
- Controls that look clickable but are not, or interactions with unclear feedback.
- Desktop-only assumptions, horizontal overflow, clipped dialogs, and cramped mobile layouts.

Do not automatically remove any pattern above. Ask: does it serve the content, hierarchy, brand, or task? If yes, keep/refine it. If not, simplify it.

## Phase 3 — Prioritize the work

Classify findings:
- **P0 Critical:** broken navigation/task, inaccessible essential control, severe overflow or content obstruction.
- **P1 High:** major hierarchy/readability problem, broken responsive layout, inconsistent shared component, misleading affordance.
- **P2 Medium:** visual inconsistency, excessive decoration, spacing/typography issue, weak empty/error state.
- **P3 Polish:** subtle alignment, transition, or decorative refinement.

Fix shared components and design tokens before page-specific duplication when doing so safely improves multiple routes. Prioritize by user impact, route coverage, and severity—not by how easy a change is.

## Phase 4 — Implement improvements

### Design system first

- Derive a small set of design tokens from the existing brand: color roles, typography scale, spacing scale, radii, borders, shadows, content widths, and breakpoints.
- Consolidate duplicate values only where the intended visual result is clear.
- Use CSS custom properties when consistent with the project.
- Prefer neutral surfaces and a restrained accent color; use semantic colors consistently.
- Ensure text and controls have sufficient contrast. Do not rely on color alone to convey status.

### Layout and typography

- Establish a clear page title, supporting context, primary action, and content hierarchy.
- Use consistent alignment and a deliberate content width.
- Choose readable line lengths and line heights. Avoid oversized type as a substitute for hierarchy.
- Use whitespace to group related content; do not create empty space without purpose.
- Vary section composition when the information architecture calls for it; avoid repetitive card grids.

### Components and interaction

- Standardize buttons, links, inputs, selects, tables, cards, navigation, badges, dialogs, and feedback states.
- Use semantic HTML and native controls where appropriate.
- Provide visible hover, focus-visible, active, disabled, loading, success, and error states where relevant.
- Make click targets usable on touch devices. Ensure keyboard navigation and labels.
- Use the project's existing icon library. Avoid mixing icon styles or using emoji as interface icons unless the product intentionally does so.
- Preserve form validation, event handlers, loading logic, permissions, and data behavior.

### React + Vite implementation rules

- Follow existing component boundaries and naming conventions.
- Avoid turning every small element into a component; extract components when they are reused or have coherent behavior.
- Keep state and effects correct. Do not add effects for values that can be derived during render.
- Avoid index keys for dynamic lists when stable identifiers exist.
- Keep route definitions and lazy loading intact unless a confirmed defect requires a change.
- Respect the existing CSS strategy. Do not add Tailwind, a UI kit, animation library, or icon package just for visual polish.
- Check asset paths and Vite public-asset conventions. Do not invent image URLs or use unrelated stock imagery as filler.
- Avoid large global selectors that unintentionally affect unrelated pages.
- Respect reduced-motion preferences and avoid unnecessary animation.

## Phase 5 — Autonomous visual testing

Use the strongest browser capability available in the environment (Antigravity browser, installed browser automation, or Playwright if already available). Follow `references/visual-testing.md`.

Minimum validation after edits:
1. Run the project's build command.
2. Run existing lint/typecheck/test commands when present.
3. Open every changed route in the browser.
4. Capture desktop (1440×900) and mobile (390×844) screenshots for changed pages; add tablet when relevant.
5. Inspect screenshots, not just console output.
6. Check console errors, failed network requests, missing assets, horizontal overflow, clipping, and sticky/fixed elements.
7. Test key interactions: navigation, primary CTA, forms, dropdowns, tabs, dialogs, table actions, and responsive menu as applicable.
8. Compare with baseline and verify no unrelated route regressed.
9. Fix issues found and repeat visual checks until no P0/P1 issues remain and P2 issues are addressed where practical.

If Playwright is not installed, first use Antigravity's built-in browser if available. Do not install a dependency automatically unless project policy allows it and the benefit is clear. Ask before adding a new dependency when it changes the project or lockfile materially. The optional script in `scripts/visual-test.mjs` requires Playwright and is not a substitute for human-like screenshot inspection.

## Phase 6 — Deliver a useful report

At completion, report:
- routes inspected and routes not accessible;
- key issues found, with severity and concrete examples;
- files/components changed and why;
- visual improvements implemented;
- build, lint, typecheck, and test results (distinguish not configured from failed);
- browser/viewport coverage and interactions actually tested;
- remaining issues or assumptions;
- per-page quality scores before/after when evidence supports them.

Do not report “100% AI slop removed”. State what was improved and what remains. Keep the report concise but specific.

## Required reference reading

Before a full audit, read:
- `references/design-principles.md`
- `references/audit-checklist.md`
- `references/react-vite-guidelines.md`
- `references/visual-testing.md`

Use `templates/audit-report.md` as the report structure when useful.
