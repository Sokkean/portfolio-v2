# Portal Feature: Animations

**Phase:** see "Scope by phase"
**Toggle keys:** `portal_animations` (master switch), `portal_click_effect`
**Admin pages:** `/admin/settings/theme` → **Animations** tab (Phase 2+), `/admin/portal` (typing words, Phase 2), `/admin/settings/features` (toggles, Phase 2)
**Particle background:** settings stored in [Theme](../theme.md)

## Overview

The whole web portal uses smooth, modern animation to feel alive and professional, matching the dark particle design. Motion is **subtle and fast** (150–700 ms), never blocks reading, and is fully disabled for visitors who prefer reduced motion.

## Scope by phase

| Phase | Animations |
|---|---|
| **MVP** | Hero particle network · hero entrance · typing effect (words from seed) · scroll reveal with stagger · skill bars · counters · hover effects on buttons/cards/links · **Ripple** click effect · mobile menu · modals · skeletons · contact form feedback · theme switch transition |
| **Phase 2** | Page transitions · **Connect** click effect · timeline drawing · gallery / carousel · admin: animations on/off, particle scope + density, click effect choice, typing words editor |
| **Phase 3** | Card 3D tilt · cursor glow (off by default) · Particle burst / Sparkle / Glow pulse click effects · admin: level (None/Subtle/Normal/Rich), speed, per-effect switches |

## Animation Catalog

### 1. Page load & page change

| Where | Animation | Duration / easing |
|---|---|---|
| First load | Navbar slides down + fades in; particles fade in | 500 ms, `ease-out` |
| Page change | Old page fades out + moves up 8px; new page fades in + moves up from 8px | 300 ms, `ease-in-out` |
| Route loading | Thin primary-colored progress bar at the top (`<NuxtLoadingIndicator>`) | while loading |
| Theme switch (dark ↔ light) | Smooth color cross-fade (View Transitions API, circle expanding from the sun/moon button; fallback: 300 ms color transition) | 400 ms |

### 2. Hero section (matches the reference design)

#### Hero background: Particle Network (constellation)

The hero section's background is an animated **network of dots connected by thin lines**, exactly like the reference screenshot: blue dots of different sizes floating slowly on the navy background, with faint lines linking dots that are close to each other.

| Property | Value (Dark, default) | Light mode |
|---|---|---|
| Area | Full hero section (100% width, 100vh), behind the hero content | same |
| Background | `--color-bg` navy `#0f172a` (no gradient behind the dots) | `#f8fafc` |
| Dot color | Primary blue at ~60% opacity (`#4f7cff` → looks like `#3b5bb5` on navy) | Primary at ~35% |
| Dot sizes | Random 1.5–4px radius; ~15% of dots are "big" nodes (3.5–4px) | same |
| Dot count | ~80 on desktop, ~40 on tablet, ~25 on mobile (scaled by screen area) | same |
| Movement | Very slow drift in random directions (0.1–0.4 px/frame), bounce softly at edges | same |
| Lines | 1px, primary color; drawn between dots closer than 140px; opacity fades with distance (close = 25%, at 140px = 0%) | close = 15% |
| Mouse | Dots within 160px connect to the cursor with lines; they are gently attracted (subtle, max 2px/frame) | same |
| Click | "Connect" effect: nearby dots pulse and briefly link to the click point; 2 new dots are added (max +20, they fade out after 10 s) | same |
| Depth | 2 layers: far layer (smaller, dimmer, slower) and near layer (bigger, brighter); slight parallax on scroll | same |
| Entry | Dots fade in over 800 ms on load, lines appear after | same |
| Transition to next section | Bottom 120px of the hero fades the canvas out into the page background (mask gradient) | same |

**Rules for the network**
- Rendered on a single `<canvas>` with `requestAnimationFrame`; no DOM elements per dot.
- Uses a spatial grid to find nearby dots (no O(n²) checks on every frame for large counts).
- Pauses when the hero is out of view (IntersectionObserver) or the tab is hidden.
- Resizes with the window (debounced 200 ms) and respects `devicePixelRatio` (max 2) for sharp dots.
- `prefers-reduced-motion: reduce` → a **static** network is drawn once (dots and lines visible, no movement).
- Colors come from theme tokens, so it follows Dark/Light and every theme preset automatically.
- Hero text stays readable: dots and lines never exceed 30% opacity behind the text area.

#### Hero content

| Element | Animation | Delay |
|---|---|---|
| "Hi, I'm" | Fade up | 0 ms |
| Name "Sokkean" | Fade up + primary color gradient shimmer once | 100 ms |
| Subtitle | **Typing effect** cycling admin-defined words | 300 ms |
| Description | Fade up | 400 ms |
| Buttons | Fade up, one after another (stagger 100 ms) | 500 ms |
| Photo | Scale from 0.95 + fade in; then a slow floating motion (±6px, 6 s loop); soft primary glow behind it | 300 ms |
| Scroll hint | Small mouse/arrow icon bouncing at the bottom | 1200 ms |

After the entrance the hero is interactive (3D tilt, mouse depth, magnetic buttons): see [intro.md](intro.md#hero-interaction-after-the-entrance).

### 3. Scroll reveal (all sections)

| Element | Animation |
|---|---|
| Section heading | Fade up; **each word rises out of a mask** one after another (70 ms apart) |
| About tiles, testimonials | **Zoom in** (`v-reveal:zoom`) with stagger |
| Services, skill categories | **3D flip up** (`v-reveal:flip`) with stagger |
| Featured project rows | Fade up one after another (`PortalListRow`, the shared editorial row), the accent hairline draws across a row on hover |
| Education / Contact | Slide in from the side (form from the left, details from the right) |
| Other cards (project & post grids) | Fade up with **stagger** (80 ms between cards) |
| Skills | Chips **pop in one after another** (`reveal-child`, 45 ms apart, slight overshoot); level bars fill from 0 to value |
| About stats | Numbers **count up** ("0 → 20+ projects") |
| Experience timeline | Vertical line **fills with the accent color as you scroll** (scroll-linked); each item slides in from the right |
| Images | Fade in + slight zoom-out (1.05 → 1) after they load (blur placeholder before) |
| Contact form | Fields fade up one after another |

Each element animates **once**, when 15% of it enters the screen.

**Scroll-linked effects** (CSS scroll-driven animations, `animation-timeline: view()`: run on the compositor with no JavaScript; browsers without support show the static state; off for reduced motion and when Animations are off):

| Element | Effect | Class |
|---|---|---|
| Hero content | Drifts down, shrinks slightly and fades as you scroll past it | `scroll-hero-exit` |
| Featured project images | Move inside their frame (parallax) | `scroll-parallax` |
| Experience timeline line | Fills top to bottom with scroll progress | `scroll-grow-y` |

Directive: `v-reveal` (fade up), `v-reveal:left` / `:right` / `:zoom` / `:flip`, `v-reveal="i"` for stagger; children `reveal-child` (`--i`) and `reveal-mask` > `reveal-word` (`--i`). Side slides never cause horizontal scrolling (`overflow-x: clip` on body). When its reveal has finished, the reveal transition is removed from the element so its own hover transitions run without delay (otherwise a hovered card waits for the stagger delay and lifts slowly).

### 4. Hover & interaction

| Element | Animation |
|---|---|
| Buttons | Lift 2px + shadow / glow (per Theme "Hover effect"); press scales to 0.97; icon in button slides 3px in its direction |
| Navbar links | Underline grows from the center; active link has a sliding pill background |
| Cards (about tiles, projects, services, experience, posts) | Shared `card-hover` utility: lift 4px + primary border in 0.35 s (transform only, no animated blur); project/post images zoom 1.05, "View" overlay fades in |
| Social & skill icons | Scale 1.1 + color change to hover color |
| 3D tilt (Phase 3: project cards, hero photo) | Slight tilt following the mouse (max 6°), desktop only |
| Cursor glow (Phase 3, **off by default**) | Soft primary-colored light following the mouse over the dark background, desktop only |
| Form inputs | Label floats up on focus; border animates to primary color |
| Theme toggle | Sun/moon icon rotates and morphs |

### 5. Click effect (anywhere on the screen)

Every click or tap **anywhere** on the portal plays a small animation at the pointer position.

| Effect (admin choice) | What happens at the click point | Phase |
|---|---|---|
| **Ripple** (default) | A ring expands from the point, a bright core shrinks away and **8 sparks burst outward** and fade (600 ms) | MVP |
| **Connect** | Nearby background particles are pulled toward the click and link with lines briefly (uses the particle canvas) | Phase 2 |
| **None** | No click effect | Phase 2 |
| Sparkle | 4–6 small star shapes pop and twinkle (500 ms) | Phase 3 |
| Glow pulse | A soft primary-colored light pulses and fades (400 ms) | Phase 3 |

Additionally:
- **Buttons, cards and links** get a press effect (buttons scale to 0.97 with an inner ripple; cards press in to 0.985 via `card-hover`).
- **Touch devices:** effect plays on tap with a slightly smaller ring (64 px).

### 6. Components & feedback

| Element | Animation |
|---|---|
| Mobile menu | Overlay fades in; links slide in with stagger; hamburger morphs into X |
| Modals (search, gallery) | Backdrop fade + panel scale from 0.95 |
| Project gallery / lightbox | Slide between images; swipe on mobile |
| Testimonials carousel | Auto-slide every 5 s with fade/slide; pause on hover |
| Loading data | Skeleton placeholders with shimmer (no layout jump) |
| Contact form submit | Button shows spinner → success check mark animation → success message fades in |
| Toasts | Slide in from the top right, fade out |
| Back-to-top button | Fades + scales in after 600px |

## Admin Controls

**A. Animations tab** (`/admin/settings/theme` → Animations)
```
Admin opens Animations tab
  → Animation level: None | Subtle | Normal (default) | Rich
      None   → no motion at all (instant)
      Subtle → fades only, short durations, no tilt / float / cursor glow
      Normal → full catalog except cursor glow
      Rich   → full catalog + cursor glow + 3D tilt everywhere
  → Speed: Slow (1.3×) | Normal (1×) | Fast (0.7×)    (multiplies all durations)
  → Switches: page transitions, scroll reveal, typing effect, hero photo float,
              card 3D tilt, cursor glow, testimonial auto-slide
  → Click effect: Ripple | Particle burst | Sparkle | Glow pulse | Connect | None
      + color (primary / accent / custom) + size (S / M / L)
  → Hero particle network:
      • Show on: Whole page (default, built: `theme.backgroundScope`) | Hero only
      • Density: Low | Medium | High   (≈ 40 / 80 / 120 dots on desktop)
      • Link distance: 100–200px (default 140)
      • Speed: 0.1–1 (default 0.3)
      • Dot color: primary (default) | accent | custom
      • Mouse interaction: on/off   • Click adds dots: on/off   • Depth layers: on/off
  → Live preview (hero + cards replay animations on "Replay")
  → Save → PUT /api/admin/settings/theme (key: animations)
```

**B. Typing words** (`/admin/portal` → Hero)
```
Typing words list (add, remove, reorder) + typing speed + pause between words → Publish
```

## Business Flow (visitor)

```
Visitor opens site
  → SSR renders all content visible (works without JavaScript; good for SEO)
  → Client hydrates → reads animation settings from /api/public/settings
  → prefers-reduced-motion: reduce OR level = None → skip all animations
  → Otherwise → hero entrance plays → scroll reveal observers start
  → Navigating → page transition → new page's reveal animations
```

## Business Rules

- Content must be visible and readable without JavaScript; animations only enhance (no content hidden behind them for SEO or slow devices).
- `prefers-reduced-motion: reduce` always wins: no movement, only instant state changes (overrides admin settings).
- Only `transform` and `opacity` are animated (GPU-friendly, no layout shift; CLS < 0.1).
- Durations 150–700 ms; nothing loops forever except the hero photo float, scroll hint and particles, and those pause when the tab is hidden.
- Hover-only effects (tilt, cursor glow) are disabled on touch devices.
- Click effect: drawn on one shared full-screen layer with `pointer-events: none` (never blocks clicks or text selection); maximum 5 effects on screen at once (older ones removed); not shown when clicking inside form inputs or while selecting text.
- Each element reveals once per page view (no re-animating when scrolling back up).
- Typing words: 1–6 items, max 40 characters each; if empty or inactive, show the static subtitle.
- All animations use the shared presets and helpers below; no one-off animation code in components (see [reusable-code.md](../../architecture/reusable-code.md)).

## Data

`site_settings` key `animations`:
```json
{
  "level": "normal",
  "speed": 1,
  "pageTransitions": true,
  "scrollReveal": true,
  "typingEffect": true,
  "heroFloat": true,
  "cardTilt": true,
  "cursorGlow": false,
  "testimonialAutoSlide": true,
  "clickEffect": { "type": "ripple", "color": "primary", "size": "md" }
}
```

Particle network settings live in the `theme` key (see [theme.md](../theme.md)):
```json
"particles": {
  "scope": "hero",
  "density": "medium",
  "linkDistance": 140,
  "speed": 0.3,
  "color": "primary",
  "minSize": 1.5,
  "maxSize": 4,
  "interactive": true,
  "clickAddsDots": true,
  "depthLayers": true
}
```

Hero section content ([Portal Content](../portal-content.md)):
```json
{ "typingWords": ["Backend Developer", "NestJS Developer", "Laravel Developer"], "typingSpeed": 80, "typingPause": 1500 }
```

## API

```
GET /api/public/settings                (includes animations)
GET /api/admin/settings/theme           PUT /api/admin/settings/theme   (animations part)
```

## Frontend

**Libraries:** none beyond Vue/Nuxt (lighter than a motion library):
- CSS keyframes and transitions + Tailwind v4 utilities (`assets/css/main.css`: `fade-up`, `float`, `ripple`, `blob`, `shimmer`, `bounce-soft`, `caret`, page transition classes).
- Nuxt built-in `<NuxtLoadingIndicator>`; View Transitions API (`experimental.viewTransition`) for the theme switch circle.

**Shared (write once, reuse everywhere)** (implemented)
- `plugins/animations.client.ts`: the `v-reveal` directive (`v-reveal` or `v-reveal="index"` for an 80 ms stagger). Content is visible without JS; elements are hidden only after the plugin adds `anim-ready` to `<html>`. Server counterpart: `plugins/animations.server.ts`.
- `.enter` class + `animation-delay` for page-load entrances (hero, navbar).
- `components/portal/PortalParticleNetwork.vue`: the hero canvas network (props: `scope`, settings from `useTheme()`); logic in `utils/particle-network.ts` (pure TS class: `init`, `update`, `draw`, `resize`, `pointer`, `burst`) so the click "Connect" effect reuses the same engine.
- `components/portal/PortalClickEffect.vue`: one global layer in `layouts/default.vue`, listens to `pointerdown` on `document`, renders the chosen effect at the pointer.
- `composables/useRipple.ts`: press ripple for `UiButton` and cards (same code for all).
- `components/portal/PortalTypingText.vue`, `PortalCounter.vue` (implemented); skill bars fill via CSS in `SectionSkills.vue`; `PortalTilt.vue`, `PortalCursorGlow.vue` arrive in Phase 3.

## Performance Rules (measured)

Measured with Chrome traces on the idle hero (3 s, 1440×900 @2×). The particle canvas was ~95% of GPU work.

| Change | GPU time / 3 s |
|---|---|
| Before (canvas at 1.5–2× resolution, 60 fps, per-line draw calls, CSS mask) | ~1,600 ms |
| Canvas at 1× resolution, lines/dots batched by opacity level, mask replaced by a gradient overlay | ~1,000 ms |
| + idle frame cap 30 fps (60 fps while the mouse moves or after a click burst) | ~350–430 ms |

- The particle engine is **time-based** (`step(f)`), so frame caps don't change the speed.
- Only one particle canvas runs at a time: the hero network is **paused** while the intro covers it.
- **No `filter: blur()` for soft glows**: use the `glow` utility (radial gradient) from `main.css`.
- No endless animations of non-composited properties (e.g. the name shimmer plays once; the typing cursor fades instead of using `step-end`).
- Hero entrance after the intro is replayed by **un-pausing** held animations (`hero-hold`), never by re-mounting (re-mounting re-decodes the photo and caused a 100+ ms hitch).
