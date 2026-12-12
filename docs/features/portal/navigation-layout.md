# Portal Feature: Navigation & Layout

**Phase:** MVP
**Toggle keys:** `portal_back_to_top` (navbar, footer and scroll progress bar are always on)
**Admin pages:** `/admin/portal/navigation` (menu items), `/admin/settings/features` (toggles)

## Overview

The shared frame around every public page: floating rounded navbar (as in the reference design), mobile menu, footer and small navigation helpers.

## What Visitors Get

| Element | Behavior |
|---|---|
| **Navbar** | Floating, rounded, semi-transparent with blur; brand on the left, menu in the center, theme toggle on the right. Becomes more solid after scrolling 50px. **Hides when scrolling down** (after 120px) and slides back on any scroll up; always shown near the top, while the mobile menu is open, and on keyboard focus |
| **Active link** | Current page or, on the home page, the section in view is highlighted (IntersectionObserver) |
| **Layout** (Settings → Theme → Layout, `theme.layout`) | `classic` (default): floating navbar + hero + stacked sections. `sidebar`: on large screens (≥1024px) a sticky left column (`PortalSidebar`: photo, name, title, bio, open-for-work, menu with the section in view highlighted, hero buttons, socials, theme toggle) replaces the navbar and the hero, and the content scrolls on the right; phones and tablets fall back to classic. `dock`: on **every** screen size a floating icon dock at the bottom (`PortalDock`: one icon per menu link, CV download, theme toggle; icons lift and grow on hover with a label above, the page or section in view is highlighted) replaces the navbar; the hero stays, the other sections sit in one focused centered column (60rem), and the back-to-top button and the hero scroll hint are hidden (the dock has Home). `topbar` (admin name **Minimal**): a solid full-width top bar with a hairline below (`PortalTopbar`: brand, numbered links with an accent underline on the active one, theme toggle); on phones a Menu button opens the full-screen menu. `fullscreen` (admin name **Fullscreen menu**): only the brand and an accent Menu button stay on screen (`PortalFullscreenNav`), on every screen size; the button opens `PortalMenuOverlay`, an opaque full-screen layer with giant numbered links, email and socials (Escape or Close shuts it; it also closes on navigation). The brand everywhere comes from `siteBrand()` in `utils/nav.ts`. Menu links without an icon get a default from their target (`navIcon()` in `utils/nav.ts`). Active link logic is shared (`useActiveNav`) |
| **Section styles** (follow the layout, `useSectionStyle()`) | Each layout has its own look for the home sections, not only its own navigation. **Cards** (Classic, Sidebar): glass cards, bento About, bento skill tiles with logo chips, showcase project cards, timeline experience. **Editorial** (Minimal, Fullscreen menu): hairline rows (`PortalListRow`), big type, mono labels. **Compact** (Dock): centered headings, résumé-style lists (`PortalCompactItem`, expandable with a native `<details>`), skill badges, a 2-column project grid. `PortalSectionHeading` switches with the style too. The hero follows it as well: Cards = name and buttons beside a tilted glass photo tile with floating badges; Editorial = a giant name across the width with a small pill-shaped photo inline and a bottom row (typing line, description, availability, buttons) under a hairline; Compact = a short "Hi, I'm <first name>" intro beside a round photo (not full screen). Testimonials and Blog look the same in every style |
| **Smooth scroll** | Menu links to home sections (`/#projects`) scroll smoothly, offset by navbar height |
| **Mobile menu** | Below 768px the menu collapses into a hamburger → full-screen overlay; closes on link click or Esc |
| **Footer** | Glass card: "Open for work" pill (Profile), name + title, footer text, email button and Download CV (when a CV is uploaded); quick links (navbar items, 2 columns on mobile); social icons + location; copyright bar; a large faded name underneath. Texts from [Portal Content](../portal-content.md) and [Profile](../profile.md) |
| **Back to top** | Round button bottom-right after scrolling 600px |
| **Scroll progress** | Thin primary-colored bar at the top of blog/project detail pages |

## Business Flow

```
Visitor scrolls home page
  → Navbar background turns solid after 50px
  → Section in view → matching menu link highlighted, URL hash updated (no history spam)
  → After 600px → back-to-top button fades in → click → smooth scroll to top
Mobile: tap hamburger → overlay menu (focus trapped) → tap link → menu closes → scroll to section
```

## Business Rules

- Menu items, labels and order come from Portal Content; links to inactive features are hidden.
- Maximum 7 top-level menu items (more go into a "More" dropdown).
- Body scroll is locked while the mobile menu is open.
- Smooth scrolling is disabled when the visitor prefers reduced motion.

## Frontend

- Components: `PortalNavbar`, `PortalMobileMenu`, `PortalFooter`, `PortalBackToTop`, `PortalScrollProgress`
- Composables: `useActiveSection.ts`, `useScrollPosition.ts` (from `@vueuse/nuxt`)
- Nuxt `router.options.ts`: `scrollBehavior` with hash support and navbar offset
