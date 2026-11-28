# Portal Feature: Intro Screen

**Phase:** Built
**Toggle key:** `portal_intro` (Features → Effects; on by default)
**Frontend:** `components/portal/PortalIntro.vue`, used in `layouts/default.vue`

## Overview

When a visitor opens the home page, they first see **only the owner's name** (large, accent gradient) and job title over the particle network, with a "Click to enter" hint. Clicking the name (or pressing Enter / Space on it) zooms it away and reveals the full portfolio.

## Hero Entrance (after the click)

The intro fades out in 0.5 s; **280 ms after the click** (when the intro is mostly gone, so the visitor actually sees it) the hero plays its entrance (`useState('hero-replay')`; the hero animations are held paused under the intro). Times below are from that start:

| Element | Animation | Starts |
|---|---|---|
| Light wave | Soft accent-colored circle grows from the center and fades | 0 ms |
| Particle network | Dots are pulled toward the center ("connect" burst) | 0 ms |
| Greeting pill | Slides in from the left | 0 ms |
| Name lines | Slide up from behind a mask, one line after the other | 150 ms |
| Photo tile | Flips in from a 3D angle into its tilted position | 300 ms |
| Typing title | Wipes in from left to right | 450 ms |
| Description | Rises and fades in | 600 ms |
| Buttons | Pop in one after another | 750 ms |
| Floating badges | Bounce in | 1000 ms |

The same entrance plays on a normal page load (when the intro was already seen). Animated properties: transform and opacity (plus a clip-path wipe for the title).

## Hero Interaction (after the entrance)

Things the visitor can play with in the hero (mouse/trackpad only; off on touch devices, for reduced motion and when the Animations switch is off):

- **3D tilt and depth:** the photo tile tilts toward the cursor; the name/text, photo, badges move at different depths (`usePointerParallax` + the `parallax` / `tilt` classes).
- No floating tech icons around the photo (removed at the owner's request).
- **Magnetic buttons:** the hero call-to-action buttons are pulled slightly toward the cursor (`v-magnetic`).
- Clicking anywhere still plays the global click effect, and the particle network reacts to the pointer.

## Business Rules

- Shown on the **home page only**, **every time the page is loaded or refreshed**. Navigating back to Home inside the site (without a reload) doesn't show it again. Visitors who arrive on another page first (`/projects/...`, `/blog/...`) never see it.
- The portfolio is still server-rendered underneath, so search engines index everything.
- Without JavaScript the intro is hidden (`<noscript>` style), so content is never blocked.
- Name and title come from Profile (single source of truth).
- Respects reduced motion and the Animations switch (no zoom, instant reveal).
- Page scrolling is locked while the intro is open.
- Entering always lands on the **hero**: scroll restoration is turned off while the intro shows, the page jumps to the top on click, and a `#section` in the address is cleared (a refresh while scrolled down, or on `/#contact`, would otherwise open in the middle of the page).
