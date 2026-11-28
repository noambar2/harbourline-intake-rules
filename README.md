# Harbourline Admissions — Intake Rules

An interactive front-end mockup of intake rules for **Harbourline University — Admissions**, a fictional university admissions team. All names, places and data are invented. There is no backend: everything runs on static mock data in `src/data/`, and edits reset on reload.

## Screens

- **Intake rules** (`#/`) — the list of intake rules, as cards or a table, with their status and totals.
- **Intake rule** (`#/:id`) — a rule's full summary: faculty intake targets, course groups and eligibility rules.
- **New intake rule** (`#/new`) — a wizard for faculty intake targets, course groups and eligibility rules (ATAR, prerequisites, Year 12 subjects). The same wizard edits or duplicates an existing rule.

## Stack

Vue 3, TypeScript, Vite, Vue Router (hash history, so deep links work on GitHub Pages).

```sh
npm install
npm run dev     # local dev server
npm run build   # type-check and production build
```

Deployed to GitHub Pages by `.github/workflows/deploy.yml` under `/harbourline-intake-rules/`.
