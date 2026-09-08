# Codebase Guidelines

To maintain professionalism and code quality, all contributors must adhere to the following strict guidelines when working on Atacama.

## Svelte & Component Architecture

- **Full TypeScript:** All `.svelte` and `.ts` files must utilize strict TypeScript typing.
- **Svelte 5 Runes Mode:** Legacy Svelte syntax is strictly forbidden. You must use `$state()`, `$derived()`, and `$props()` exclusively. `bindable()` must be used correctly for two-way bindings across components.
- **Component Colocation:** Route-specific components (e.g. tabs for the Settings page) should be colocated inside the respective `routes/` directory (e.g., `src/routes/settings/tabs/`). Shared or application-wide components must reside in `src/lib/components/`.
- **File Size Management:** Svelte files that grow excessively large (>400-500 lines) must be broken down into smaller, modular, and logical sub-components to ensure maintainability and scalability. State must be lifted to the parent or passed down correctly.
- **English Only:** All variables, comments, and strings within the codebase must be written in English.
- **No Dummy Data:** Production builds must not contain hardcoded placeholder UI data.

## Styling Rules (Tailwind CSS)

Atacama features a distinct, premium, Apple-inspired aesthetic.

- **No Custom CSS:** All styling must be achieved using Tailwind CSS utility classes. Avoid creating custom CSS files (except for global variables in `layout.css`).
- **Cards & Modals:** Must use `rounded-3xl` and `backdrop-blur`.
- **Buttons:** Must use `rounded-2xl`.
- **Forbidden Effects:** Do not use `box-shadow`, glow, neon effects, or gradient borders. The UI relies strictly on flat colors, transparency, and blurs.
- **Minimalist Icons:** Prefer pure CSS rendering, text/typographic characters (e.g., `✕`, `▼`), or inline SVGs over heavy icon webfonts for core application UI to ensure maximum performance and sleek aesthetics.
- **Dark Mode First:** All components must explicitly define `dark:` classes for flawless dark mode integration.

## Accessibility (a11y)

- Do not suppress Svelte accessibility warnings (`svelte-ignore a11y-*`).
- Interactive elements must use proper semantic HTML (`<button>`, `<a>`, `<input>`).
- Icon-only buttons must have `title` and `aria-label` attributes.
- Use `select-none` on UI text elements to make the app feel like a native desktop binary, not a web page.
