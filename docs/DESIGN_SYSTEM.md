# ELECTRO WADIA design system

[AGENTS.md](../AGENTS.md) is the repository policy. This guide describes the current implementation and the UI verification standard.

## Visual language and tokens

Use a restrained premium electronics style. Maintain a clear shopping hierarchy, consistent spacing, legible product details, and visible actions. Prefer existing type sizes, padding, radii, and elevation. Use gradients and glows sparingly and keep targeted changes within their own surfaces.

The source of truth is [src/styles/index.css](../src/styles/index.css). Tailwind CSS 4 maps semantic CSS variables through `@theme inline`. Prefer utilities such as `bg-background`, `text-foreground`, `bg-card`, `bg-popover`, `text-muted-foreground`, `border-border`, `border-input`, and `outline-ring`.

| Token or role           | Current default or behavior                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| Brand navy, blue, cyan  | `#071323`, `#2563eb`, `#00bfff`. Admin appearance settings can override these tokens.                 |
| Shared background       | Light `#f5f7fb`, dark `#080d16`.                                                                      |
| Shared foreground       | Light `#0b1726`, dark `#e6edf6`.                                                                      |
| Shared card             | Light `#ffffff`, dark `#101926`.                                                                      |
| Shared muted foreground | Light `#526175`, dark `#94a3b8`.                                                                      |
| Primary shopping action | `primary` uses brand blue. Pair each semantic fill with its foreground token.                         |
| Contact and success     | Green `whatsapp` for WhatsApp and `success` for successful states.                                    |
| Promotions              | Orange `warning` token and `promo` button variant.                                                    |
| Repairs                 | Purple `repair` where it distinguishes service actions.                                               |
| Destructive             | Red `destructive`, combined with clear text and confirmation where appropriate.                       |
| Radius and elevation    | Base radius `0.875rem` with derived `sm` through `2xl` tokens. Reuse `shadow-soft` and `shadow-lift`. |

Inter Variable is the self-hosted default, with Cairo Variable applied for Arabic via `html[lang='ar']`. Keep body copy and controls readable, allow longer translations to wrap, and check prices, stock labels, and form errors at narrow widths.

## Components and accessibility

- Reuse the Radix-backed primitives and styles in [src/components/ui](../src/components/ui), including `Button`, form fields, dialogs, sheets, tables, badges, skeletons, and feedback. Reuse existing product, home, and layout components and Lucide React icons.
- Use `Button` variants from [button.tsx](../src/components/ui/button.tsx), including `primary`, `whatsapp`, `promo`, `repair`, `destructive`, `navy`, `outline`, `soft`, and `ghost`. Keep links for navigation and buttons for actions. Give icon-only controls a localized accessible name and retain disabled, loading, hover, focus, and press feedback.
- Target WCAG 2.2 AA where applicable. Use meaningful landmarks and headings, native semantics, labeled fields, appropriately described errors, useful image alt text, and visible focus. Use empty alt text for decorative images. Check keyboard order, dialog focus containment and return, dismiss actions, and accessible status announcements.
- Pair state colors with text or another accessible cue. Check text and control contrast on actual surfaces in both themes, including configurable colors. Prefer touch targets of at least 44 × 44 CSS px where practical. The regular `Button` and `icon` sizes already use 44px at the default root size.

## Responsive layout

Tailwind's current defaults are mobile first. The viewport sweep is a verification matrix, separate from the breakpoints.

| Utility | Minimum width at default root size |
| ------- | ---------------------------------- |
| Base    | All widths                         |
| `sm`    | 640px (40rem)                      |
| `md`    | 768px (48rem)                      |
| `lg`    | 1024px (64rem)                     |
| `xl`    | 1280px (80rem)                     |
| `2xl`   | 1536px (96rem)                     |

- Reuse `.container-page`: full width up to `80rem`, with `1rem` inline gutters, growing to `1.5rem` at 640px. Check the existing compact header treatment below 360px, desktop navigation at `lg`, and mobile sticky actions and bottom navigation below `lg`.
- Design base styles for mobile, then add wider layouts. Use flexible grid and flex sizing, logical padding and alignment, wrapping, and `min-w-0` where needed. Preserve aspect ratios and reserve space for media. Keep intentional scrolling contained in product rails or responsive table wrappers.
- Verify **320, 375, 390, 430, 640, 768, 1024, 1280, 1440, and 1920 CSS px** for major layouts. For smaller changes, choose relevant widths and breakpoint edges. Check overlap, clipped text, page overflow, sticky controls and safe-area insets, menus, modals, dropdowns, forms, tables, and touch targets. A broken mobile or tablet layout blocks completion.
- Check French LTR and Arabic RTL. Use logical utilities such as `ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, and `end-*`. Flip only directional controls where the meaning calls for it. Preserve the orientation of logos, photography, and non-directional icons.

## Themes and official artwork

- The [theme provider](../src/features/theme/theme-provider.tsx) sets the root `.dark` class and supports light, dark, and system preferences. Preference order is the saved visitor choice, the admin default, then the OS when the selected preference is system. Preserve `ew-theme`, `color-scheme`, and the early theme initialization in [index.html](../index.html).
- Use paired semantic tokens across the storefront and portaled menus and dialogs. Verify backgrounds, foregrounds, borders, focus, shadows, icons, forms, and action states under both themes. Avoid hardcoded colors that make theme switching inconsistent.
- Official originals are [logo-dark.png](../public/branding/logo-dark.png) for dark surfaces, [logo-light.png](../public/branding/logo-light.png) for light surfaces, and [app-icon.png](../public/branding/app-icon.png) for compact use and derived favicon/PWA assets. Reuse [BrandLogo](../src/components/brand/logo.tsx) and its optimized WebPs. The header and footer both use theme-aware artwork. Preserve artwork, transparency, proportions, reserved layout space, and admin overrides.
- Theme-specific overrides take precedence over the shared configured logo, then the official default. Compact branding and the browser tab favicon have separate overrides. Installed PWA and Apple Touch icons and the static offline page use bundled assets. See the [README branding instructions](../README.md#logos-et-icônes) for regeneration.

## Motion and asset performance

Prefer CSS transitions on opacity and transform, roughly **150–250 ms** for ordinary interactions. The shared button uses 200 ms. Use the existing `animate-pop`, `animate-fade-up`, and skeleton styles where appropriate. Honor the stylesheet's `prefers-reduced-motion` rules and avoid continuous decorative motion, heavy libraries, layout animation, or delayed interaction.

Keep images sharp and appropriately sized. Use WebP or AVIF when suitable, preserve transparency, and set dimensions or aspect ratio to avoid layout shifts. Prioritize the critical image and lazy-load secondary media. Validate appearance and navigation on slower mobile connections when the task changes image loading.
