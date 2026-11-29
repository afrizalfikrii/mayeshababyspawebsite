# Design principles: intentional, not ornamental

## The central test
A design decision is good when it improves comprehension, prioritization, trust, accessibility, or task completion. Decoration is not inherently bad; decoration without a job is noise.

## Visual hierarchy
- Make the primary task obvious within a few seconds.
- Use size, weight, contrast, position, and whitespace as a coordinated system—not all at maximum intensity.
- Keep page titles, section headings, supporting text, metadata, and actions visually distinct.
- Avoid multiple competing primary actions in one region.

## Typography
- Prefer one primary type family and a restrained set of weights unless the brand requires more.
- Use a consistent scale; avoid arbitrary one-off font sizes.
- Keep body text comfortable to read and secondary text legible.
- Avoid long all-caps labels, excessive tracking, and low-contrast gray text.
- Ensure font loading has sensible fallbacks and does not cause layout instability.

## Color
- Define roles (background, surface, text, muted text, border, primary, success, warning, danger) rather than ad-hoc hex values everywhere.
- Keep accent color meaningful and limited.
- Check contrast in actual component states, including disabled and hover states.
- Do not use red/green alone to communicate status.

## Spacing and geometry
- Use a repeatable spacing scale (for example 4/8/12/16/24/32/48) adapted to the product.
- Align related content to shared edges.
- Use cards only when grouping, separation, or interaction benefits from a container.
- Avoid excessive nested surfaces, borders, and shadows.
- Use consistent radii, but allow controls, panels, and overlays to differ when their roles differ.

## Composition
- Let content determine layout. A data table, editorial page, booking form, and analytics dashboard should not all become the same card grid.
- Mix density intentionally: key summary, detail, and supporting information need different visual weight.
- Use imagery only when it explains, contextualizes, or strengthens the product. Never add random stock imagery to fill whitespace.
- Keep alignment and rhythm consistent while allowing meaningful variation between sections.

## Motion and effects
- Animation should communicate state, continuity, or hierarchy—not merely make the page feel “modern”.
- Keep motion short and subtle; support `prefers-reduced-motion`.
- Use blur, glow, gradients, and glass effects sparingly and only when they fit the brand and context.

## Responsive design
- Design for content reflow, not just scaled desktop layouts.
- Prioritize the primary task on narrow screens.
- Ensure controls are touch-friendly, text remains readable, and dialogs fit the viewport.
- Avoid fixed widths that cause horizontal scrolling.

## Accessibility baseline
- Use semantic landmarks and heading order.
- Provide labels for form controls and accessible names for icon-only buttons.
- Preserve visible keyboard focus.
- Ensure sufficient contrast and meaningful error/help text.
- Use buttons for actions and links for navigation.
- Manage focus in dialogs and menus when the project supports them.
