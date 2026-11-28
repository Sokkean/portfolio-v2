# Portal Feature: Accessibility, Responsive & Performance

**Phase:** MVP
**Toggle:** always on

## Overview

Quality rules every portal page must meet, so the portfolio works for everyone, on every device, and loads fast.

## Responsive

| Breakpoint | Layout |
|---|---|
| < 640px (mobile) | One column; hero photo above text; hamburger menu |
| 640–1024px (tablet) | Two-column grids; hero side by side when space allows |
| ≥ 1024px (desktop) | Full layout as in the reference design; content max width 1200px |

## Accessibility Rules

- All interactive elements are reachable and usable with the keyboard; visible focus ring.
- Color contrast WCAG AA (enforced by [Theme](../theme.md) validation).
- Images have alt text (required in [Media Library](../media.md)); decorative images use `alt=""`.
- Particle background and animations respect `prefers-reduced-motion`.
- One `<h1>` per page; headings in order; landmarks (`header`, `nav`, `main`, `footer`).
- Forms have labels and announce errors to screen readers.
- "Skip to content" link as the first focusable element.

## Performance Targets

| Metric | Target |
|---|---|
| Lighthouse Performance / Accessibility / SEO | ≥ 90 each |
| Largest Contentful Paint (LCP) | < 2.5 s on 4G |
| Cumulative Layout Shift (CLS) | < 0.1 |
| JS for the home page | < 200 KB gzipped |

## Performance Rules

- Images through `@nuxt/image` (webp/avif, responsive sizes, lazy-load below the fold; hero photo preloaded).
- Particle canvas loads after the page is interactive and pauses when the tab is hidden.
- Public API responses cached (in-memory or Redis later) and invalidated on publish.
- Fonts self-hosted with `font-display: swap`.
- Admin code is never included in portal bundles (separate routes, `ssr: false`).
