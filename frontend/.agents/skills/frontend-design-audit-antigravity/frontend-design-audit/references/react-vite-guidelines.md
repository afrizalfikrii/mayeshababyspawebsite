# React + Vite project guidelines

## Inspect first
- Read `package.json` and the lockfile to identify scripts and package manager.
- Inspect `src/main.*`, `src/App.*`, router configuration, `vite.config.*`, and CSS entry points.
- Determine whether the project uses React Router, TanStack Router, file-based routing, or custom state routing.
- Identify existing design tokens, component folders, asset conventions, and tests.

## Routing discovery
- Treat the actual router configuration as authoritative.
- Follow nested routes, lazy imports, route guards, and redirects.
- Use navigation links as a cross-check, not as the only route source.
- Do not access protected pages by bypassing authentication or authorization. Use legitimate test credentials if provided; otherwise record the limitation.

## Styling
- Continue with the existing styling system. Avoid mixing multiple styling approaches.
- For plain CSS, prefer component-scoped class names and shared custom properties over broad element selectors.
- For CSS Modules, preserve module boundaries.
- For Tailwind, use the project's installed version and existing conventions; do not assume class availability across versions.
- For CSS-in-JS, follow existing theme/provider patterns.
- Do not add global resets or font imports without checking what already exists.

## React behavior safety
- Preserve props, state transitions, handlers, validation, route parameters, and data contracts.
- Avoid changing component keys, conditional rendering, effect dependencies, or form semantics unless required and understood.
- Avoid using array indexes as keys for reorderable or dynamic content.
- Keep server/API data real; do not hardcode fake dashboard values to improve screenshot composition.
- Do not remove loading, empty, or error states just because the happy path looks cleaner.

## Vite-specific notes
- Respect `base` and asset path configuration in `vite.config.*`.
- Public assets are referenced according to Vite's public directory rules; imported assets should follow the existing module pattern.
- Do not assume the development server uses port 5173; inspect scripts and config output.
- Environment variables exposed to browser code must follow the project's `VITE_` convention. Never expose secrets in client code.

## Completion
- Run the actual project scripts that exist; do not invent `lint` or `typecheck` commands.
- Build output is a technical check, not visual QA.
- Review diffs and ensure formatting/lint changes do not obscure unrelated edits.
