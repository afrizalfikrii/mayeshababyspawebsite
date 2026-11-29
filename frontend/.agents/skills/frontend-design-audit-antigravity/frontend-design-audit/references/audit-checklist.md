# Full frontend audit checklist

Use one checklist per route plus a shared-shell checklist. Mark each item Pass / Needs work / Not applicable and add evidence.

## Inventory
- [ ] Route discovered from router or navigation
- [ ] Access requirements understood (public/authenticated/role-specific)
- [ ] Loading, empty, error, success, and disabled states identified where applicable
- [ ] Shared layout and reusable components identified

## Hierarchy and content
- [ ] Page purpose is clear
- [ ] Page title and supporting context are clear
- [ ] Primary action is easy to identify
- [ ] Content order matches the user's task
- [ ] Labels and helper copy are specific and useful
- [ ] No fake metrics, placeholder copy, or redundant labels

## Layout and spacing
- [ ] Content aligns to a consistent grid
- [ ] Spacing follows a coherent scale
- [ ] Content width is appropriate
- [ ] No excessive nested cards or repeated card grids
- [ ] No clipping, overlap, or accidental empty space
- [ ] Dense content remains scannable

## Typography and color
- [ ] Type scale and weights are consistent
- [ ] Body text and muted text remain readable
- [ ] Contrast is sufficient for text and controls
- [ ] Accent and semantic colors have consistent roles
- [ ] Decorative effects do not compete with content

## Components and interaction
- [ ] Buttons have consistent hierarchy and states
- [ ] Inputs have labels, help, validation, and error states
- [ ] Links look and behave like links
- [ ] Icon style and sizing are consistent
- [ ] Focus-visible state is present
- [ ] Keyboard operation works for key controls
- [ ] Loading/disabled states prevent confusing duplicate actions

## Responsive
- [ ] No horizontal overflow at 390px viewport width
- [ ] Navigation works on mobile
- [ ] Columns and grids reflow logically
- [ ] Dialogs/popovers fit the viewport
- [ ] Tables have a usable narrow-screen strategy
- [ ] Touch targets and spacing are usable
- [ ] Tablet breakpoint behavior is intentional

## Technical regression
- [ ] No new console errors
- [ ] No failed local asset requests
- [ ] No broken routes or links
- [ ] Existing form and navigation behavior preserved
- [ ] Build and available checks pass
- [ ] No unrelated files or features changed
