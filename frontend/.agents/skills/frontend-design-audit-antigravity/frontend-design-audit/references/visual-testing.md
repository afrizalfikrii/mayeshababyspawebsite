# Autonomous visual testing workflow

## Preferred order of tools
1. Antigravity's built-in browser / browser interaction capability, if available.
2. Existing project browser tests or installed Playwright/Cypress setup.
3. Optional Playwright script included in this skill, after confirming Playwright is already installed or after obtaining permission to add it.
4. If no browser automation exists, run build/checks and clearly report that visual validation could not be performed. Do not pretend screenshots were inspected.

## Viewports
Minimum:
- Desktop: 1440 × 900
- Mobile: 390 × 844

Add tablet (768 × 1024 or 820 × 1180) if the layout has a breakpoint, sidebar collapse, or grid transition in that range. Test smaller 320–360px widths when the audience/device support makes it relevant.

## Route coverage
- Use the real route inventory from the router.
- Test each public route and each authenticated route for which valid test access exists.
- For dynamic routes, use representative real or approved test records.
- Include relevant interaction states: open navigation, expanded dropdown, invalid form, empty result, loading state, dialog, and success feedback.
- Record inaccessible routes and why; do not silently skip them.

## Screenshot review
For each screenshot, inspect:
- hierarchy and first-screen clarity;
- alignment, spacing, density, and typography;
- contrast and visual noise;
- overflow, clipping, overlap, sticky/fixed elements;
- mobile content order and control sizing;
- consistency with shared components and other routes.

A screenshot capture alone is not a review. Open and inspect the image or use a browser visual inspection capability.

## Browser and runtime checks
- Record console errors and warnings introduced by the change.
- Check failed requests and missing fonts/images/icons.
- Verify navigation and primary actions.
- Submit forms with valid and invalid input where safe.
- Check focus order and keyboard operation for key interactions.
- Verify no horizontal scroll at target widths.

## Iteration loop
1. Capture baseline.
2. Make a small coherent batch of changes.
3. Capture the same routes and viewports.
4. Compare before/after.
5. Fix regressions and high-priority issues.
6. Repeat until no P0/P1 visual or functional issues remain.

Avoid endless polishing. Stop when further changes are subjective, low-impact, or risk degrading a working design.
