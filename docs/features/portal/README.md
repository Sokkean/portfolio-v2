# Web Portal Features

Visitor-facing features of the public site. Content features (Projects, Skills, Blog, ...) are in [../](../); these files cover how the portal itself behaves.

Every feature here can be switched **Active / Inactive** by the admin in [Feature Toggles](../feature-toggles.md) (except Error Pages and Accessibility, which are always on).

| Feature | What visitors get | Default | Phase | Doc |
|---|---|---|---|---|
| Intro screen | Only the name at first; click it to enter the portfolio (every page load of the home page) | Active | Built | [intro.md](intro.md) |
| Theme | Dark / Light toggle, theme presets (Midnight Blue, Ocean, Forest, Sunset, Purple Neon, Minimal, Paper), particle background, admin-set colors, buttons, icons, fonts | Active | MVP / Phase 2 | [../theme.md](../theme.md) |
| Glass Design | Modern glassmorphism: frosted navbar, cards, buttons, modals over blurred color blobs | Active | MVP / Phase 2 | [glass-design.md](glass-design.md) |
| Navigation & Layout | Floating navbar, mobile menu, active section highlight, smooth scroll, back-to-top, scroll progress bar | Active | MVP | [navigation-layout.md](navigation-layout.md) |
| Animations | Click effect anywhere on screen (ripple, particle burst, sparkle, ...), page load and page transitions, hero entrance, typing effect, scroll reveal with stagger, counters, timeline drawing, hover/tilt effects, theme switch transition, skeleton loading; admin sets level and speed | Active | MVP / Phase 2 | [animations.md](animations.md) |
| Filter / Search | Instant in-browser filter on Projects (and Blog) | Always on | Phase 2 | [search.md](search.md) |
| SEO & Sharing | Meta tags, Open Graph images, sitemap, structured data; share buttons in Phase 2 | Active | MVP / Phase 2 | [seo-sharing.md](seo-sharing.md) |
| Language | Data stored as EN/KM from MVP; switcher in Phase 3 | Inactive | MVP (data) / Phase 3 | [language.md](language.md) |
| Error & Maintenance Pages | 404, 500, maintenance page | Always on | MVP | [error-pages.md](error-pages.md) |
| Accessibility & Performance | Keyboard navigation, reduced motion, fast loading, responsive | Always on | MVP | [accessibility-performance.md](accessibility-performance.md) |
