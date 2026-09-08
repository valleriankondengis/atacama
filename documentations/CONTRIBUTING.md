# Contributing to Atacama

Thank you for your interest in contributing! We want to keep Atacama highly polished, professional, and lightweight. To ensure your pull requests are merged smoothly, please follow these guidelines.

## General Guidelines

- **Follow Existing Documentation:** Always read and strictly adhere to the guidelines established in the `documentations/` directory (such as `CODEBASE.md`, `STRUCTURE.md`, and `ARCHITECTURE.md`) before making any code or structural changes.
- **Open an Issue First:** For major features or architectural changes, please open an issue to discuss it before writing code.
- **English Only:** All pull requests, commit messages, code comments, and variable names must be in English.

## Development Standards

Before submitting a pull request, ensure your code complies with our technical standards outlined in the [Codebase Guidelines](CODEBASE.md).

- Ensure your code utilizes Svelte 5 runes (`$state`, `$derived`, etc.).
- Ensure your UI additions strictly follow the Tailwind CSS utility constraints (no shadow, no glow, Apple-inspired).
- Do not introduce new heavyweight NPM or Cargo dependencies without extreme justification.
- **Plugin Routes:** When modifying global layout or sidebar navigation, ensure you do not break the dynamic plugin page router (`src/routes/plugin/[id]/+page.svelte`). Plugins heavily rely on `use:injectHtml` and reactive DOM lifecycle hooks to function properly.

## Pre-Commit Checks

Before committing your code, please run the following scripts to ensure it passes all formatting, linting, and type-checking tests:

```bash
# Formats code using Prettier
npm run format

# Lints code to catch stylistic and syntactic errors
npm run lint

# Enforces strict TypeScript type checking across the whole project
npm run check
```

## Pull Request Format

- Briefly explain the purpose of your PR.
- Link the PR to the relevant issue.
- Provide before/after screenshots if you are changing the user interface.
