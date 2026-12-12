# Feature: Theme (Dark / Light)

**Phase:** MVP / Phase 2 / Phase 3 (see "Scope by phase")
**Backend module:** `backend/src/modules/settings/` (key `theme`)
**Admin pages:** `/admin/settings/theme` (Phase 2+)
**Portal pages:** all (navbar sun/moon toggle)

## Overview

The admin controls the look of the portal: dark/light mode, primary color, background effect, and the colors and style of buttons and icons.

## Scope by phase

Every extra option must be built, tested in Dark and Light, and contrast-checked, so the theme grows in steps:

| Phase | What exists |
|---|---|
| **MVP** | **Midnight Blue** only (values from the seed, no admin page). Visitor Dark / Light toggle. Hero particle network. Glass design with fixed values. Tokens already used everywhere, so later phases only change values. |
| **Phase 2** | Admin Theme page: **Presets** gallery, **primary color**, default mode, allow visitor toggle, **glass on/off**, **animations on/off**, particle network scope (hero / whole page) and density, click effect (Ripple / Connect / None). |
| **Phase 3** | Fine-tuning: per-button colors / style / shape / size / hover effect, per-icon colors / style / size, fonts and corner radius, glass sliders and blob colors, animation level and speed, extra click effects, custom presets. |

Sections below describe the full design; items marked *(Phase 3)* are not built before Phase 3.

Two built-in modes. **Dark** is the reference design: deep navy background, blue accent, an animated particle network (dots joined by thin lines) behind the content, and a floating rounded navbar. **Light** uses the same layout with a light background and the same accent color.

| Token | Dark (default) | Light |
|---|---|---|
| `--color-bg` | `#0f172a` (navy) | `#f8fafc` |
| `--color-surface` | `#111a2e` (navbar / cards) | `#ffffff` |
| `--color-border` | `#1e293b` | `#e2e8f0` |
| `--color-text` | `#f1f5f9` | `#0f172a` |
| `--color-muted` | `#94a3b8` | `#475569` |
| `--color-primary` | `#4f7cff` (name highlight, primary button) | `#3b6cf6` |
| Particles | blue dots + lines, ~30% opacity | slate/blue dots + lines, ~20% opacity |

### Theme Presets (web portal)

Ready-made looks for the web portal. Each preset sets **all** tokens (colors, buttons, icons, background effect, font, corner radius) for both Dark and Light. The admin picks one, then can fine-tune it.

| Preset | Look | Background effect | Font | Default mode |
|---|---|---|---|---|
| **Midnight Blue** (default, reference design) | Navy `#0f172a` + blue `#4f7cff` | Particle network | Inter | Dark |
| **Ocean** | Deep teal `#042f2e` + cyan `#22d3ee` | Particles (wave motion) | Inter | Dark |
| **Forest** | Dark green `#052e16` + emerald `#34d399` | Gradient | Plus Jakarta Sans | Dark |
| **Sunset** | Charcoal `#1c1917` + orange `#fb923c` | Gradient (warm glow) | Poppins | Dark |
| **Purple Neon** | Near-black `#0c0a1d` + violet `#a78bfa` | Particles + glow | Space Grotesk | Dark |
| **Black & Gold** | Black `#0a0a0a` + gold `#d4af37` (light: ivory + deep gold `#8a6a12`) | Particle network | Inter | Dark |
| **Minimal** | White `#ffffff` + black `#111827` | None | Inter | Light |
| **Paper** | Cream `#faf7f2` + brown `#92400e` | None | Lora (headings) + Inter | Light |

- Every preset has a Dark and a Light version, so the visitor's sun/moon toggle keeps working.
- Every preset uses the [glass design](portal/glass-design.md) by default, with blob colors matching the preset (Minimal and Paper use light glass intensity).
- *(Phase 3)* Admin can **save the current settings as a custom preset** (e.g. "My Brand") and switch back to it later.
- Fonts are loaded only for the active preset (self-hosted, `font-display: swap`).

### Hero Background Styles (built)

Admin picks the background behind the **hero and the intro screen** in Settings → Theme → *Hero background* (`theme.background`, default `particles`). Every style uses the theme's accent color, follows Dark / Light, and stops moving when Animations are off or the visitor prefers reduced motion.

| Style (`background`) | Look | How it is drawn |
|---|---|---|
| `particles` | Particle network: dots joined by lines, reacts to the mouse, clicks add dots | Canvas (`PortalParticleNetwork`), options in the *Particle network* card |
| `stars` | Starfield: drifting dots without lines | Same canvas with lines off (density / speed still apply) |
| `aurora` | Large accent glows drifting slowly | `glow` gradients, transform-only animation |
| `grid` | Grid lines moving slowly, edges faded, soft spotlight following the mouse | CSS pattern + `glow` spotlight (`--mx` / `--my` from the hero) |
| `dots` | Dot matrix moving slowly, spotlight following the mouse | CSS pattern + spotlight |
| `gradient` | Still accent glows (calmest) | `glow` gradients, no animation |
| `none` | Plain background color | — |

**Show on** (`theme.backgroundScope`, built): `page` (default) draws the background once, fixed behind every portal page (in `layouts/default.vue`), and the hero has none of its own; `hero` keeps it behind the hero only. With `page`, glass panels drop `backdrop-filter` and use the opaque glass color (`html.bg-page`), because live blur over a moving layer re-renders every frame (glass-design.md, Performance).

Component: `PortalHeroBackground` (used by the default layout, `SectionHero` and `PortalIntro`). Performance rules still apply: no `filter: blur()`, no masks on animated layers (edges fade with a gradient overlay), canvas at 1× with the 30 fps idle cap.

### Button & Icon Tokens (editable by admin, Phase 3)

Buttons and icons on the portal use their own tokens, so the admin can change them without touching code. Each color has a Dark and a Light value.

| Token | Used for | Default (Dark) | Default (Light) |
|---|---|---|---|
| `--btn-primary-bg` | "View Projects", form submit | `#4f7cff` | `#3b6cf6` |
| `--btn-primary-text` | | `#ffffff` | `#ffffff` |
| `--btn-primary-hover-bg` | | `#3b6cf6` | `#2f5be0` |
| `--btn-secondary-bg` | "Contact Me" | `transparent` | `transparent` |
| `--btn-secondary-text` | | `#f1f5f9` | `#0f172a` |
| `--btn-secondary-border` | | `#f1f5f9` | `#0f172a` |
| `--btn-secondary-hover-bg` | | `rgba(255,255,255,0.08)` | `rgba(15,23,42,0.06)` |
| `--btn-radius` | All buttons | `8px` | `8px` |
| `--icon-color` | Navbar, social, skill and service icons | `#f1f5f9` | `#0f172a` |
| `--icon-hover-color` | | `#4f7cff` | `#3b6cf6` |
| `--icon-accent-color` | Highlighted icons (theme toggle, section icons) | `#4f7cff` | `#3b6cf6` |

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Toggle dark/light (if allowed); choice is remembered |
| Admin | Set default mode, allow/deny visitor toggle, primary color, background effect and particle options; change button colors, style, shape and size; change icon colors, style and size; reset to defaults; live preview; own toggle in admin panel |

## Business Flow

**A. Admin configures the theme** (`/admin/settings/theme`)
```
Admin opens Theme settings → GET /api/admin/settings/theme
  → Tabs:
      [Presets]
      • Gallery of preset cards (mini hero preview in Dark + Light)
      • Click "Apply" → all tokens filled from the preset (not saved yet, preview updates)
      • (Phase 3) "Save as custom preset" → name → stored for later
      • (Phase 3) Custom presets can be renamed or deleted (built-in presets cannot)
      [General]
      • (Phase 3) Font: heading font, body font (from a curated list)
      • (Phase 3) Corner radius: Sharp | Rounded | Very rounded (cards, navbar, images)
      • Default mode: Dark | Light | System
      • Allow visitors to toggle: on/off  (shows sun/moon button in navbar)
      • Primary color: color picker (default #4f7cff)
      • Background effect: Particles | Gradient | None
      • Particle network options (hero / whole page, density, link distance, speed, color,
        mouse, click adds dots, depth): full spec in portal/animations.md → "Hero background"
      [Buttons] (Phase 3)
      • Primary button: background, text, hover color (Dark + Light values)
      • Secondary button: background, text, border, hover color (Dark + Light values)
      • "Use primary color" checkbox → button colors follow the primary color automatically
      • Style: Solid | Outline | Soft | Gradient (primary); Outline | Ghost | Solid (secondary)
      • Shape: Square (4px) | Rounded (8px) | Pill (999px)
      • Size: Small | Medium | Large
      • Hover effect: None | Lift | Glow
      [Icons] (Phase 3)
      • Icon color, hover color, accent color (Dark + Light values)
      • Icon style: Outline | Solid | Duotone   (maps to an Iconify icon set, e.g. lucide / heroicons-solid)
      • Icon size: Small (16px) | Medium (20px) | Large (24px)
      • Social icons: Monochrome (icon color) | Brand colors (GitHub black, LinkedIn blue, ...)
      • Skill icons: Original logo colors | Monochrome
      [Glass]
      • Phase 2: glass On/Off · Phase 3: intensity, blur, opacity, blobs → see portal/glass-design.md
      [Animations]
      • Phase 2: animations On/Off, particle scope + density, click effect (Ripple / Connect / None)
      • Phase 3: level, speed, per-effect switches, extra click effects → see portal/animations.md
  → Live preview panel (hero with both buttons, navbar icons, social icons, skill chips;
    Dark and Light side by side, updates while editing)
  → "Reset to default" per tab
  → Save → PUT /api/admin/settings/theme → stored in site_settings (key = 'theme')
  → Public cache for /api/public/settings is invalidated → new visitors get the new theme
```

**B. Visitor uses the theme**
```
Visitor opens site
  → SSR reads GET /api/public/settings → theme config
  → Resolve mode: cookie `theme` (visitor's last choice)
                  → else admin default (Dark / Light / System → prefers-color-scheme)
  → <html class="dark"> set during SSR (no flash of wrong theme)
  → CSS variables injected: --color-primary = admin's primary color
  → ParticlesBackground renders on client only (canvas), respects prefers-reduced-motion
Visitor clicks sun/moon icon → toggle mode → save to cookie (1 year)
```

**C. Admin panel theme**
```
Admin panel has its own sun/moon toggle in the topbar
  → Same tokens as the portal, without the particle background (keeps tables readable)
  → Choice stored in cookie `admin-theme`, independent from the public site
```

## Business Rules

- Dark is the default if no setting exists (seeded with the **Midnight Blue** preset).
- Applying a preset replaces all theme tokens; any manual change afterwards marks the theme as "Customized (based on <preset>)".
- Built-in presets are read-only and shipped in code; custom presets (Phase 3) are stored in the database (maximum 10).
- Presets must pass the same contrast checks as manual colors; a custom preset that fails cannot be saved.
- Theme presets change the public portal only; the admin panel keeps its default design.
- Primary color must pass a contrast check (WCAG AA ≥ 4.5:1 against white button text); otherwise the API returns 400 with a message.
- If "Allow visitors to toggle" is off, the toggle button is hidden and the admin default is always used.
- Particle animation pauses when the tab is hidden and is disabled when `prefers-reduced-motion: reduce` is set.
- Components never hard-code hex colors; they use the CSS variable tokens.
- Every button text/background pair must pass WCAG AA contrast (≥ 4.5:1) in both Dark and Light; otherwise the API returns 400 naming the failing pair, and the admin form shows a warning before saving.
- Icon colors must have at least 3:1 contrast against `--color-bg` in each mode.
- Colors are stored as hex or `rgba()` only; anything else is rejected.
- If "Use primary color" is on, button colors are derived from the primary color and the individual button color fields are disabled.
- Button and icon settings are global (all portal buttons/icons). Which icon a specific button or menu item shows is chosen per item in [Portal Content](portal-content.md).
- Styles apply to the public portal only; the admin panel keeps its default design.

## Database

Stored in `site_settings` with key `theme`:
```json
{
  "preset": "midnight-blue",
  "customized": false,
  "fonts": { "heading": "Inter", "body": "Inter" },
  "radius": "rounded",
  "defaultMode": "dark",
  "allowToggle": true,
  "primaryColor": "#4f7cff",
  "background": "particles",
  "particles": { "scope": "hero", "density": "medium", "linkDistance": 140, "speed": 0.3,
                 "color": "primary", "minSize": 1.5, "maxSize": 4, "interactive": true,
                 "clickAddsDots": true, "depthLayers": true },
  "buttons": {
    "usePrimaryColor": true,
    "primary":   { "style": "solid",
                   "dark":  { "bg": "#4f7cff", "text": "#ffffff", "hoverBg": "#3b6cf6" },
                   "light": { "bg": "#3b6cf6", "text": "#ffffff", "hoverBg": "#2f5be0" } },
    "secondary": { "style": "outline",
                   "dark":  { "bg": "transparent", "text": "#f1f5f9", "border": "#f1f5f9", "hoverBg": "rgba(255,255,255,0.08)" },
                   "light": { "bg": "transparent", "text": "#0f172a", "border": "#0f172a", "hoverBg": "rgba(15,23,42,0.06)" } },
    "shape": "rounded",
    "size": "md",
    "hoverEffect": "lift"
  },
  "icons": {
    "style": "outline",
    "size": "md",
    "socialColors": "monochrome",
    "skillColors": "original",
    "dark":  { "color": "#f1f5f9", "hover": "#4f7cff", "accent": "#4f7cff" },
    "light": { "color": "#0f172a", "hover": "#3b6cf6", "accent": "#3b6cf6" }
  }
}
```

Custom presets (Phase 3):
```
theme_presets (id, name UNIQUE, tokens JSONB, created_at, updated_at)   -- max 10, built-in presets live in code
```

## API

```
GET /api/public/settings              (includes theme)
GET /api/admin/settings/theme         PUT /api/admin/settings/theme
POST /api/admin/settings/theme/reset  { section: "general" | "buttons" | "icons" }
GET  /api/admin/theme-presets         (built-in + custom)
POST /api/admin/theme-presets         { name }  (save current theme as custom preset, Phase 3)
PATCH /api/admin/theme-presets/:id    DELETE /api/admin/theme-presets/:id   (Phase 3)
```

## Frontend

- Pages: `admin/settings/theme.vue`
- Components: `UiThemeToggle`, `UiButton` (variant, size, shape read from tokens), `UiIcon` (wraps `<Icon>`, applies icon style/size/color tokens), `PortalNavbar` (floating rounded), `PortalParticlesBackground` (`<ClientOnly>` canvas), `AdminThemePreview`, `AdminColorPicker` (Dark/Light pair + contrast indicator), `AdminIconPicker` (searchable Iconify picker)
- Composables: `useTheme.ts` (resolve mode, toggle, apply CSS vars for colors, buttons and icons)
- All portal buttons must use `UiButton` and all icons `UiIcon`, so admin changes apply everywhere
- Built-in presets are defined once in `backend/src/modules/settings/theme-presets.ts`; the frontend never duplicates them: the admin gallery loads them from `GET /api/admin/theme-presets`, and the portal only receives the active tokens from `/api/public/settings`
- Components: `AdminPresetGallery`, `AdminPresetCard`
- CSS: Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));` and tokens mapped with `@theme` in `assets/css/main.css`
- Particles: lightweight custom canvas component; `@tsparticles/vue3` only if more effects are needed
