# Portal Feature: Glass Design (Glassmorphism)

**Phase:** MVP (glass style, fixed values) · Phase 2 (admin On/Off) · Phase 3 (intensity, blur and opacity sliders, blob colors)
**Toggle key:** `portal_glass` (off → solid surfaces with the same layout)
**Admin pages:** `/admin/settings/theme` → **Glass** tab (Phase 2+)

## Overview

The web portal uses a modern **glassmorphism** style: frosted, semi-transparent panels floating over the dark particle background and soft colored light blobs. It extends the reference design (floating navbar, navy background, blue accent) and works in both Dark and Light mode and with every [theme preset](../theme.md).

## Design Language

| Element | Glass treatment |
|---|---|
| **Background** | Theme background + 2–3 large blurred color blobs (primary + accent, 20–30% opacity) slowly drifting, so the glass has something to blur. **Not in the hero**: the hero keeps the clean navy + particle network look from the reference design; blobs start below the hero |
| **Navbar** | Floating rounded glass bar: `backdrop-blur 16px`, background 60% opacity, 1px light border, soft shadow; becomes slightly more opaque after scrolling |
| **Hero photo** | Glass frame around the photo with a glowing gradient border |
| **Cards** (projects, services, testimonials, posts, skills groups) | Glass panels: `backdrop-blur 12px`, background 8% white (dark) / 60% white (light), 1px border with a subtle top-left highlight (gradient border) |
| **Buttons** | Primary: solid with glow. Secondary: glass button (blur + light border), as in "Contact Me" |
| **Inputs** (contact form, search) | Glass fields; border turns primary color on focus |
| **Modals, mobile menu, toasts, dropdowns** | Stronger glass (blur 24px) over a dimmed backdrop |
| **Section headings** | Small glass "pill" label above the heading (e.g. "✦ My Work") |
| **Badges / tags** | Small glass chips (tech tags, status, "Open for work") |
| **Hover** | Glass becomes a bit brighter, border highlight follows the mouse (light reflection), card lifts |

### Glass Tokens

| Token | Dark | Light |
|---|---|---|
| `--glass-bg` | `rgba(255,255,255,0.06)` | `rgba(255,255,255,0.60)` |
| `--glass-bg-strong` | `rgba(255,255,255,0.10)` | `rgba(255,255,255,0.75)` |
| `--glass-border` | `rgba(255,255,255,0.12)` | `rgba(15,23,42,0.08)` |
| `--glass-highlight` | `rgba(255,255,255,0.25)` (top-left gradient) | `rgba(255,255,255,0.90)` |
| `--glass-blur` | `12px` | `12px` |
| `--glass-shadow` | `0 8px 32px rgba(0,0,0,0.35)` | `0 8px 32px rgba(15,23,42,0.08)` |
| `--blob-opacity` | `0.25` | `0.35` |

## Admin Controls

```
/admin/settings/theme → Glass tab
  → Glass style: On | Off (solid)
  → Intensity: Light | Medium (default) | Strong     (sets blur + opacity together)
  → Fine-tune: blur (4–32px), panel opacity (0–30% dark / 40–90% light), border opacity
  → Background blobs: On/Off, colors (primary + accent by default), movement On/Off
  → Gradient border highlight: On/Off
  → Live preview (navbar + hero + 2 cards in Dark and Light)
  → Save → PUT /api/admin/settings/theme (key: glass)
```

## Business Rules

- Text on glass must still pass WCAG AA contrast (≥ 4.5:1) against the **worst case** behind it; the admin preview warns, and the API rejects opacity values that fail.
- If the browser does not support `backdrop-filter`, panels fall back to a solid semi-opaque color (no broken look).
- On low-power devices (`prefers-reduced-transparency`, or `navigator.hardwareConcurrency <= 4` on mobile) blur is reduced to 6px and blobs stop moving.
- Maximum blur 32px; large blurred areas are limited (navbar, cards, modals) to keep scrolling smooth.
- **No live blur over the animated canvas.** A `backdrop-filter` above the moving particle network must re-blur every frame and causes stutter. So:
  - While the navbar is over the hero, it uses **no backdrop blur**: a more opaque glass color (`--glass-bg-strong`, ~72% of the theme's background color, mixed from `--color-bg` so every preset tints it) + border + shadow, which looks the same over the dark hero.
  - Real `backdrop-filter` blur is switched on only when the navbar is over static sections (after the hero), via the same scroll observer that changes the navbar style.
  - Hero content (photo frame, buttons) uses glass color and gradient borders **without** `backdrop-filter`.
  - Glass cards are only placed over static backgrounds (blobs move slowly with CSS transforms on their own layer, which is cheap).
  - With the whole-page background (`theme.backgroundScope: page`), every glass panel uses the opaque glass color without `backdrop-filter` (`html.bg-page` in `main.css`).
- Test on a mid-range Android phone before launch: scrolling over the hero must stay at ~60 fps.
- The admin panel does **not** use glass (keeps tables readable); it is a portal-only style.
- All glass surfaces use the shared `glass` utilities / `UiGlass` component, never one-off CSS.

## Data

`site_settings` key `glass`:
```json
{
  "enabled": true,
  "intensity": "medium",
  "blur": 12,
  "opacity": { "dark": 0.06, "light": 0.6 },
  "borderOpacity": 0.12,
  "blobs": { "enabled": true, "moving": true, "colors": ["primary", "accent"] },
  "gradientBorder": true
}
```

## Frontend

- Tailwind v4 custom utilities in `assets/css/main.css`: `@utility glass { ... }`, `@utility glass-strong { ... }`, `@utility glass-border { ... }` reading the glass tokens
- Components: `UiGlass` (wrapper: `as`, `strong`, `interactive`), `PortalBackgroundBlobs`, `PortalGlassCard`, `AdminGlassPreview`
- Composable: `useTheme()` also applies glass tokens
