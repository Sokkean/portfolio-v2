# Reusable Code (DRY)

**Rule:** when the same logic is needed in two or more places, write it **once** as a shared function, service, composable or component and call it everywhere. Never copy and paste logic between features.

## How to decide

1. Before writing a function, search `common/` (backend) and `composables/`, `utils/`, `components/ui/` (frontend) for an existing one.
2. Used in **one** feature only → keep it inside that feature.
3. Used (or clearly about to be used) in **two or more** features → move it to the shared location below and import it.
4. Duplicate found while working → refactor it into one shared function in the same change.
5. Shared functions are small, typed, have one job, and are covered by a unit test.

## Backend shared code (`backend/src/common/`)

The features in [../features/](../features/) repeat the same operations. These are written once:

| Shared code | Location | Replaces duplicated logic in |
|---|---|---|
| `paginate(model, query, options)` → `{ data, meta }` | `common/utils/paginate.ts` | Every list endpoint (projects, posts, messages, media, ...) |
| `PaginationQueryDto` (`page`, `limit`, `q`, `sort`) | `common/dto/pagination-query.dto.ts` | Every list query DTO (extend it) |
| `ReorderDto` + `reorder(model, ids[])` (transaction updating `sort_order`) | `common/dto/reorder.dto.ts`, `common/utils/reorder.ts` | Skills, experiences, educations, projects, services, testimonials, social links, nav items, portal sections |
| `generateUniqueSlug(model, title, excludeId?)` | `common/utils/slug.ts` | Projects, posts, categories, tags |
| `ContentStatusService` (`publish`, `unpublish`, `schedule`, `archive`, `restore`) + `ChangeStatusDto` | `common/services/content-status.service.ts` | Projects, posts |
| `softDelete(model, id)` / `restore(model, id)` / `publishedWhere()` (Prisma `where` for public queries) | `common/utils/soft-delete.ts`, `common/utils/published-where.ts` | Projects, posts and all public endpoints |
| `findOrFail(model, where, name)` → throws `NotFoundException` | `common/utils/find-or-fail.ts` | Every `findOne` / `update` / `delete` |
| `sanitizeHtml(html)` / `renderMarkdown(md)` | `common/utils/sanitize.ts` | Portal content, projects, posts |
| `checkContrast(fg, bg)` → ratio | `common/utils/color.ts` | Theme (primary color, buttons, icons) |
| `RevalidateService.paths(paths[])` (calls Nuxt `/_revalidate`) | `common/services/revalidate.service.ts` | Every admin write that changes public data |
| `StorageService` (`put`, `delete`, `url`; local / GitHub drivers) | `modules/storage/` | Media uploads, CV, thumbnails |
| `MailService.send(template, to, data)` (Resend) | `modules/mail/` | Contact notification, auto-reply, new sign-in alerts |
| `Translatable` type + `TranslatableDto` + `pick(field, locale)` | `common/types/`, `common/utils/translate.ts` | Every translatable text field |
| `@Public()`, `@RequireFeature()`, `@CurrentUser()` | `common/decorators/` | All controllers |
| `TransformInterceptor`, `HttpExceptionFilter` | `common/interceptors/`, `common/filters/` | Standard response and error shape (global) |
| `MediaService.assertExists(ids[])` / `isInUse(id)` | `modules/media/media.service.ts` (exported) | Every feature that stores a `media_id` |

**Base CRUD:** simple list features (skills, experiences, educations, services, testimonials, social links) share a generic `BaseCrudService<T>` (`common/services/base-crud.service.ts`) with `findAll`, `findOne`, `create`, `update`, `remove`, `reorder`. A feature service extends it and only adds what is different.

## Frontend shared code (`frontend/app/`)

| Shared code | Location | Replaces duplicated logic in |
|---|---|---|
| `useApi()` ($fetch + token + refresh + error toast) | `composables/useApi.ts` | Every admin API call |
| `useCrud(resource)` → `list`, `get`, `create`, `update`, `remove`, `reorder`, `loading`, `pagination` | `composables/useCrud.ts` | Every admin list/form page |
| `useConfirm()` (confirm dialog, returns `Promise<boolean>`) | `composables/useConfirm.ts` | Delete, archive, deactivate feature, restore version |
| `useToast()` | `composables/useToast.ts` | All success/error messages |
| `useFormErrors()` (maps API 400 errors to fields) | `composables/useFormErrors.ts` | Every admin form |
| `usePageSeo()` | `composables/usePageSeo.ts` | Every public page |
| `v-reveal` directive (variants `:left` `:right` `:zoom` `:flip`, stagger, `reveal-child` / `reveal-word` children) + keyframes and `scroll-*` scroll-linked classes in `main.css` | `plugins/animations.client.ts`, `assets/css/main.css` | Every animated element on the portal |
| `useActiveSection()` | `composables/` | Navbar active link |
| `useListFilter(items, options)` | `composables/` | Projects and Blog in-browser filter |
| `useTrack()` (wraps `umami.track`) | `composables/` | CV download, contact submit, demo clicks |
| `glass` / `glass-strong` / `glass-border` Tailwind utilities + `UiGlass` | `assets/css/main.css`, `components/ui/` | Navbar, cards, buttons, inputs, modals, menus (all glass surfaces) |
| `ParticleNetwork` engine (`utils/particle-network.ts`) + `PortalParticleNetwork` | `utils/`, `components/portal/` | Hero background, whole-page background option, "Connect" click effect, theme preview |
| `PortalClickEffect` (one global layer) + `useRipple()` | `components/portal/`, `composables/` | Click effect anywhere + press ripple on buttons and cards |
| `PortalSectionHeading` | `components/portal/` | Every home-page section heading (accent line + mono label, title, subtitle) |
| `PortalListRow` (editorial row: meta column + content, hover hairline) | `components/portal/` | Editorial section style (Skills, Projects, Experience, Education, Services) |
| `useSectionStyle()` (cards / editorial / compact, from the page layout) | `composables/` | Every home section and `PortalSectionHeading` |
| `PortalCompactItem` (round icon, title, subtitle, meta; expandable) | `components/portal/` | Compact style: Experience, Education, Services |
| `PortalProjectLinks`, `PortalEducationLinks`, `PortalServiceFeatures` | `components/portal/` | The same buttons / links / feature list in every section style |
| `PortalHeroButtons` (hero call-to-action buttons, magnetic, pop-in) | `components/portal/` | Every hero style in `SectionHero` |
| `PortalFilterChips` (All + one pill per option) | `components/portal/` | `PortalFilterBar` (Projects, Blog) |
| `navIcon(item)` (menu link icon, with defaults per section / page) | `utils/nav.ts` | `PortalDock` (any menu that shows icons) |
| `siteBrand(portal)` (site name, else the owner's name) | `utils/nav.ts` | `PortalNavbar`, `PortalTopbar`, `PortalFullscreenNav`, `PortalMenuOverlay` |
| `PortalMenuOverlay` (full-screen menu) | `components/portal/` | Fullscreen layout, Minimal layout on phones |
| `usePointerParallax(el)` + `.parallax` (`--depth`) / `.tilt` classes | `composables/usePointerParallax.ts`, `assets/css/main.css` | Mouse depth and 3D tilt (hero) |
| `card-hover` utility | `assets/css/main.css` | Hover lift + accent border on every portal card |
| `v-magnetic` directive | `plugins/magnetic.client.ts` (+ `.server.ts` no-op) | Call-to-action buttons pulled toward the cursor |
| `formatDate`, `formatDuration`, `truncate`, `slugify` | `utils/` (auto-imported) | Timeline, cards, tables, forms |
| `UiButton`, `UiIcon`, `UiInput`, `UiModal`, `UiBadge`, `UiPagination`, `UiTable` | `components/ui/` | All buttons, icons, inputs, modals (`UiInput` takes a leading `icon` and a `#trailing` slot, e.g. a show-password button) |
| `AdminDataTable` (search, filter, pagination, sort, row actions) | `components/admin/` | Every admin list page |
| `AdminSortableList` (drag and drop → calls `reorder`) | `components/admin/` | Every reorderable list |
| `AdminStatusBadge` + `AdminStatusMenu` | `components/admin/` | Projects, posts, messages |
| `AdminMediaPicker`, `AdminColorPicker`, `AdminIconPicker`, `AdminMarkdownEditor` | `components/admin/` | All forms that pick media, colors, icons or edit Markdown |
| `AdminCrudPage` (layout: header + create button + table + form drawer) | `components/admin/` | Simple CRUD pages (skills, services, testimonials, ...) |
| Shared types `Paginated<T>`, `ContentStatus`, `Media` | `types/` | All API types |

## Example

Bad (duplicated in skills, services and testimonials services):
```ts
async reorder(ids: number[]) {
  await this.prisma.$transaction(
    ids.map((id, i) => this.prisma.skill.update({ where: { id }, data: { sortOrder: i } })),
  );
}
```

Good (written once, called everywhere):
```ts
// common/utils/reorder.ts
export function reorder(prisma: PrismaService, model: SortableModel, ids: number[]) {
  return prisma.$transaction(
    ids.map((id, i) => (prisma[model] as any).update({ where: { id }, data: { sortOrder: i } })),
  );
}

// modules/skills/skills.service.ts
reorder(dto: ReorderDto) {
  return reorder(this.prisma, 'skill', dto.ids);
}
```
