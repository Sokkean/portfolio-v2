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
| **Layout** (Settings → Theme → Layout, `theme.layout`) | `classic` (default): floating navbar + hero + stacked sections. `sidebar`: on large screens (≥1024px) a sticky left column (`PortalSidebar`: photo, name, title, bio, open-for-work, menu with the section in view highlighted, hero buttons, socials, theme toggle) replaces the navbar and the hero, and the content scrolls on the right; phones and tablets always use classic. Active link logic is shared (`useActiveNav`) |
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
