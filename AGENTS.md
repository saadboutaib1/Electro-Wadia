# ELECTRO WADIA agent instructions

This is the canonical development policy for Codex, Claude Code, and other coding agents working in this repository.

ELECTRO WADIA is a premium electronics and computer store in Settat, Morocco. Build for mobile first, French by default, Arabic RTL, and prices in MAD (DH / درهم). Preserve light and dark themes, cash on delivery and payment in store, WhatsApp ordering and support, and owner-managed administration. Prioritize accessibility, security, speed, maintainability, and low operating costs.

## Before editing

- Check the current branch and working tree with `git status --short --branch`. Inspect relevant diffs and preserve owner and agent changes, including untracked files.
- Stay on the authorized branch. `main` is stable and `design` is for UI/UX. Get authorization for branch changes, feature or fix branches, commits, pushes, merges into `main`, branch deletion, destructive Git actions, and public deployment. Never force-push or publish the private repository.
- Read only the instructions and files relevant to the task. Proceed directly for clear, small changes. Outline complex or risky work briefly and obtain any required authorization before acting.

## Implementation rules

- Preserve the React/Vite/TypeScript/Tailwind architecture and existing data contracts. Reuse typed components, hooks, formatters, and repository methods. Keep fixes focused and dependencies lean.
- Every UI change must work across mobile, tablet, and desktop, in French LTR and Arabic RTL, and in light and dark mode. Use the design tokens, official artwork, logical CSS properties, accessible controls, and reduced-motion handling. Verify keyboard use and visible focus where relevant.
- Put translatable UI copy in the appropriate French and Arabic resources, including accessible names, errors, and admin UI. Preserve locale and theme persistence, existing language labels, and original brand and product artwork orientation.
- Keep daily business configuration in the existing admin settings and content model. Preserve saved values. Explain and obtain authorization before schema or backend work outside the requested scope.
- Protect catalog, search, cart, favorites, comparison, checkout, WhatsApp, services, admin, authentication, and PWA behavior. Design-only tasks must leave business logic, payments, order processing, authentication, and database schemas intact.
- Keep RLS and permission checks in force. Validate public input and uploads, sanitize editable content, and trust backend totals and stock checks. Keep credentials, customer data, and production data out of commits, logs, and PWA caches. Keep demo and production data separate. Get explicit authorization before production migrations, production data changes, security policy changes, or destructive database operations.
- Preserve SEO and truthful commercial content. Verify terms, costs, and alternatives before proposing an external service. Get explicit approval before paid services, subscriptions, hosting upgrades, or payment gateways.

## Verification and handoff

- Run the smallest checks that cover the risk. Broaden regression testing for shared UI, commerce, admin, or data changes. For UI changes check the relevant widths, both locales and themes, accessibility, and affected behavior. Review the final diff and branch.
- Report changes, key files, relevant responsive/locale/theme checks, actual test results, limitations, current branch, and commit/push status when applicable. Disclose blocked or skipped verification. Only mark work complete when the requested behavior and required checks are satisfied.

## Read as needed

- [Design system](docs/DESIGN_SYSTEM.md) for tokens, components, branding, motion, accessibility, and viewport checks.
- [Development guidelines](docs/DEVELOPMENT_GUIDELINES.md) for architecture, localization, commercial features, Git, security, SEO, performance, and verification commands.
- [README](README.md) for setup, [project plan](PROJECT_PLAN.md) for historical status and pending work, [security notes](docs/SECURITY.md) and [deployment runbook](docs/DEPLOYMENT.md) for operational details.
