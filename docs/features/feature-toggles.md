# Feature: Feature Toggles (Active / Inactive)

**Phase:** MVP (admin page `/admin/features`; features not built yet are listed as "Coming soon" and cannot be switched on)
**Backend module:** `backend/src/modules/features/`
**Admin pages:** `/admin/features`
**Portal pages:** all (inactive features disappear everywhere)

## Overview

The admin can switch whole features **Active** or **Inactive**. An inactive feature is completely removed from the public portal (home section, pages, menu links, public API), but its content is kept and can still be prepared in the admin panel, so it can be turned back on at any time without losing data.

**Not to be confused with** the eye icon in [Portal Content](portal-content.md), which only hides a section on the home page while the feature's own pages keep working. See "Two different hide switches" there.

## Which features can be toggled

| Feature | Default | When inactive, visitors don't see |
|---|---|---|
| **Content features** | | |
| [Skills](skills.md) | Active | Skills section |
| [Experience](experience.md) | Inactive (on once real jobs are added) | Experience section |
| [Education & Certificates](education.md) | Active | Education section |
| [Projects](projects.md) | Active | Featured Projects section, `/projects`, `/projects/:slug` |
| [Services](services.md) | Inactive | Services section, "Get a quote" buttons |
| [Testimonials](testimonials.md) | Inactive | Testimonials section |
| [Blog](blog.md) | Inactive | Blog section, `/blog`, `/blog/:slug` |
| [Contact form](contact.md) | Active | Contact form (email / phone from Profile still shown) |
| CV download ([Profile](profile.md)) | Active | "Download CV" button |
| **Web portal features** | | |
| Intro screen ([Intro](portal/intro.md)) | Active | Name-only intro before the portfolio |
| Animations ([Animations](portal/animations.md)) | Active | All animations (site becomes static; hero network drawn still) |
| Click effect ([Animations](portal/animations.md)) | Inactive | Animation at the click/tap point |
| Glass design ([Glass Design](portal/glass-design.md)) | Active | Frosted glass panels (solid panels shown instead) |
| Back to top ([Navigation](portal/navigation-layout.md)) | Inactive | Back-to-top button |
| Share buttons ([SEO & Sharing](portal/seo-sharing.md)) | Inactive | Share buttons on project/post pages |
| Language switcher ([Language](portal/language.md), Phase 3) | Inactive | EN / KH switch, `/km/*` pages |
| **Not toggleable** | | |
| Auth, Profile, Portal Content, Theme, Media, Settings, Dashboard, SEO meta, error pages, accessibility | Always on | — |

Fine-grained animation choices (typing effect, page transitions, cursor glow, ...) are **settings** in Theme → Animations, not feature toggles.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Only sees active features |
| Admin | See all features with status, switch Active/Inactive, see what will be hidden before confirming |

## Business Flow

**A. Admin toggles a feature**
```
Admin → /admin/features → GET /api/admin/features
  → Two groups: Content features | Web portal features (name, description, switch, last changed)
  → Switch Blog to Inactive
  → Confirm dialog: "This will hide: Blog section, /blog pages, Blog menu link. Content is kept."
  → PATCH /api/admin/features/blog { isActive: false }
  → RevalidateService clears cached portal pages
  → Portal: Blog section, menu link and pages disappear
```

**B. Visitor visits the site**
```
SSR GET /api/public/portal → includes activeFeatures: ["skills", "projects", ...]
  → SectionRenderer skips sections whose feature is inactive
  → Navbar / footer skip links pointing to inactive features
  → Route middleware feature.ts: /blog/** with blog inactive → 404 page
  → Public API: GET /api/public/posts with blog inactive → 404 { message: "Feature not available" }
```

**C. Admin panel behavior**
```
Sidebar: inactive features stay in the menu with an "Inactive" badge
  → Admin can still create and edit content (e.g. write blog posts before launching the blog)
  → Banner on the feature page: "This feature is inactive. Visitors can't see it." + [Activate] button
Portal Content section list: 🔒 "Feature inactive" badge with a link here
Dashboard: cards for inactive features are hidden
```

## Business Rules

- Core features cannot be deactivated (API returns 400).
- Deactivating never deletes data; reactivating restores everything as it was.
- Inactive feature = its sections, menu items, footer links, pages, sitemap entries and public endpoints are all hidden or return 404.
- Feature status is checked on the **backend** (source of truth), not only hidden in the UI.
- Contact form inactive: public `POST /api/public/contact` returns 404; the Contact section shows email/phone only.
- Features that are not built yet (only the Language switcher) are shown as "Coming soon" and the API refuses to switch them on.
- **Default: a focused portfolio**: only Hero, About, Skills, Projects, Contact form and CV download are on.
- Seed data sets the defaults from the table above.

## Database

```
features     (key PK, group 'content' | 'portal', name, description, is_active, is_core, updated_at)
             -- keys: skills, experience, education, projects, services, testimonials, blog,
             --       contact_form, cv_download, portal_animations, portal_click_effect,
             --       portal_glass, portal_back_to_top, portal_share_buttons, portal_language_switch
```

## API

```
GET   /api/public/features                 → ["skills", "projects", ...]  (active keys only, also in /portal)
GET   /api/admin/features                  (all, with status)
PATCH /api/admin/features/:key             { isActive }
```

**Backend enforcement:** decorator `@RequireFeature('blog')` on public controllers; `FeatureGuard` reads cached feature status and throws `NotFoundException` when inactive. Admin controllers are not blocked.

## Frontend

- Pages: `admin/settings/features.vue`
- Composables: `useFeatures.ts` (`isActive(key)`, loaded once on SSR with portal data)
- Middleware: `feature.ts` (named route middleware; pages declare `definePageMeta({ feature: 'blog' })`)
- Components: `AdminFeatureSwitch`, `AdminInactiveBanner`; sidebar shows `UiBadge` "Inactive"
- `SectionRenderer`, `PortalNavbar` and footer filter by `useFeatures().isActive()`
