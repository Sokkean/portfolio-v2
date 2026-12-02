# Frontend Architecture (Nuxt 4 + Tailwind CSS v4)

## Project Structure (official Nuxt 4 `app/` directory convention)

```
frontend/
├── app/
│   ├── app.vue
│   ├── app.config.ts
│   ├── assets/
│   │   └── css/
│   │       └── main.css             # @import "tailwindcss"; dark variant + theme tokens (see features/theme.md)
│   ├── components/                  # auto-imported; folder = name prefix
│   │   ├── ui/                      # UiButton, UiInput, UiModal, UiTable, UiBadge, UiPagination, UiThemeToggle
│   │   ├── portal/                  # PortalNavbar, PortalParticlesBackground, PortalProjectCard, PortalSkillList,
│   │   │                            # PortalTimeline, PortalContactForm, PortalPostCard, PortalSocialLinks, ...
│   │   ├── sections/                # SectionRenderer + one component per portal section key
│   │   │                            # (SectionHero, SectionAbout, SectionSkills, SectionProjects, ...)
│   │   └── admin/                   # AdminSidebar, AdminTopbar, AdminDataTable, AdminMediaPicker,
│   │                                # AdminMarkdownEditor, AdminSectionEditor, AdminThemePreview, AdminStatCard, ...
│   ├── composables/
│   │   ├── useApi.ts                # $fetch wrapper: baseURL, Bearer token, auto-refresh on 401
│   │   ├── useAuth.ts
│   │   ├── useFeatures.ts           # isActive(key) for feature toggles
│   │   └── useTheme.ts              # resolve mode (cookie → admin default → system), toggle, apply CSS vars
│   ├── layouts/
│   │   ├── default.vue              # public portal: navbar + particles + footer
│   │   ├── admin.vue                # sidebar + topbar
│   │   └── auth.vue                 # centered login card
│   ├── middleware/
│   │   ├── auth.ts                  # protects /admin/** → redirect /admin/login
│   │   ├── guest.ts                 # signed-in admin can't open /admin/login
│   │   ├── feature.ts               # 404 for pages of inactive features (definePageMeta({ feature }))
│   │   └── maintenance.global.ts    # maintenance page for visitors
│   ├── error.vue                    # 404 / 500 pages (features/portal/error-pages.md)
│   ├── pages/
│   │   ├── index.vue                # renders portal sections in admin-defined order
│   │   ├── about.vue
│   │   ├── contact.vue
│   │   ├── projects/
│   │   │   ├── index.vue
│   │   │   └── [slug].vue
│   │   ├── blog/
│   │   │   ├── index.vue
│   │   │   └── [slug].vue
│   │   └── admin/
│   │       ├── login.vue            # email + password
│   │       ├── setup-2fa.vue
│   │       ├── index.vue            # dashboard
│   │       ├── profile.vue
│   │       ├── skills.vue  experiences.vue  educations.vue
│   │       ├── services.vue  testimonials.vue  media.vue  account.vue
│   │       ├── projects/  index.vue  create.vue  [id].vue
│   │       ├── posts/     index.vue  create.vue  [id].vue
│   │       ├── messages/  index.vue  [id].vue
│   │       ├── portal/    index.vue  navigation.vue  footer.vue  seo.vue  history.vue
│   │       └── settings/  index.vue  theme.vue  features.vue
│   ├── plugins/
│   │   └── auth.client.ts           # silent refresh on app start
│   ├── stores/                      # Pinia
│   │   ├── auth.ts
│   │   └── settings.ts
│   ├── types/                       # API response types (Project, Skill, Paginated<T>, ...)
│   └── utils/                       # auto-imported helpers: formatDate, truncate
├── i18n/locales/en.json             # UI labels (km.json added in Phase 3)
├── public/                          # favicon, robots.txt
├── server/
│   └── routes/_revalidate.post.ts   # clears cached pages when the backend publishes (secret header)
├── nuxt.config.ts                   # nitro preset cloudflare_module + KV cache; routeRules (swr, /admin ssr:false); Umami script
├── wrangler.toml                    # Worker "portfolio-web": assets, KV binding CACHE, service binding to API
├── Dockerfile                       # optional local Docker run
├── tsconfig.json
├── .env.example                     # NUXT_API_PROXY_TARGET, NUXT_PUBLIC_SITE_URL, NUXT_PUBLIC_UMAMI_ID, ...
└── package.json
```

## Conventions

- **No duplicate code:** shared logic goes in `composables/` (`useApi`, `useCrud`, `useConfirm`, `useToast`, `useFormErrors`, ...), `utils/` and `components/ui|admin/` (`AdminDataTable`, `AdminSortableList`, `AdminCrudPage`, ...) and is reused by every page. See [reusable-code.md](reusable-code.md).
- Tailwind CSS v4 via `@tailwindcss/vite` in `nuxt.config.ts`; class-based dark mode with `@custom-variant dark (&:where(.dark, .dark *));`. Colors are CSS variables mapped with `@theme`; no hard-coded hex colors in components.
- Modules: `@pinia/nuxt`, `@vueuse/nuxt`, `@nuxt/icon` (MVP); `@nuxt/image`, `@nuxtjs/i18n`, `@nuxtjs/seo`, `@sentry/nuxt` when their phase arrives.
- Animations: CSS keyframes in `assets/css/main.css` + the `v-reveal` directive (`plugins/animations.client.ts`) + shared components (`PortalTypingText`, `PortalCounter`, `PortalParticleNetwork`, `PortalClickEffect`); respect reduced motion. See [features/portal/animations.md](../features/portal/animations.md).
- Deployed to **Cloudflare Workers** (Nitro preset `cloudflare_module`); SSR page cache stored in Workers KV. Code must be Workers-compatible (no Node-only APIs such as `fs` in server code).
- Portal uses SSR; admin is client-only. `routeRules`: `'/': { swr: 3600 }`, `'/projects/**': { swr: 3600 }`, `'/admin/**': { ssr: false }`. In production Cloudflare routes `/api/*` to the backend; in dev Nuxt proxies `/api` to `localhost:3001`.
- Images use the absolute URLs the API returns (`StorageService.url`: jsDelivr for the GitHub media repo, or the R2 media domain).
- Cloudflare Turnstile widget on the contact form and admin login.
- Analytics: Umami script on portal pages only; custom events through `useTrack()`.
- Errors: `@sentry/nuxt`.
- UI labels (buttons, form labels) come from `i18n/locales/en.json`, never hard-coded, so Khmer can be added in Phase 3.
- Public pages fetch with `useAsyncData` / `useFetch`; admin pages use `useApi()`.
- `useSeoMeta()` on every public page, using page SEO from Portal Content with fallback to default SEO.
- Admin pages set `definePageMeta({ layout: 'admin', middleware: 'auth' })`.
- No portal text is hard-coded; it comes from `GET /api/public/portal` (see [features/portal-content.md](../features/portal-content.md)).
