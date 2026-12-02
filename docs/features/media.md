# Feature: Media Library

**Phase:** MVP (upload API + `AdminImageUpload` inside forms) · Phase 2 (Media Library page: grid, search, picker, usage)
**Backend module:** `backend/src/modules/media/`
**Admin pages:** `/admin/media`
**Portal pages:** none (files are served by URL)

## Overview

Central storage for all images and files. Every other feature picks images from here instead of uploading separately.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | View/download files through their public URLs |
| Admin | Upload (drag and drop, multiple), browse grid, search, edit alt text, delete unused files |

## Business Flow

```
Admin selects files → POST /api/admin/media (multipart)
  → Validate type (jpg, png, webp, svg, pdf) and size (≤ 5 MB)
  → Images: resize (max 1920px) and convert to webp with sharp; create thumbnail
  → StorageService.put(file) → local disk in dev (`backend/uploads/`) or, in production, a commit to the public GitHub media repo (`STORAGE_DRIVER=github`) or Cloudflare R2
     (driver chosen by STORAGE_DRIVER, see architecture/deployment.md)
  → Save media record (storage key, not a full URL) → return { id, url, thumbnailUrl }

Other feature forms → "Choose image" → AdminMediaPicker modal → select → media id saved
```

## Business Rules

- Features store the `media_id`, never a raw URL.
- A file still used by any record cannot be deleted (API returns 409 with where it is used).
- Alt text is required for images used on the portal (accessibility and SEO).
- File names are replaced by a UUID on storage to avoid collisions.
- Only `StorageService` reads or writes files; URLs are built by `StorageService.url(key)`, so moving between local disk, GitHub and R2 only needs the files copied with the same keys and a new `MEDIA_PUBLIC_URL` (no data change).

## Database

```
media (id, storage_key, thumbnail_key, original_name, mime_type, size,
       width, height, alt JSONB {en,km}, created_at)
```

## API

```
POST   /api/admin/media                 (multipart, multiple files)
GET    /api/admin/media?type=&q=&page=
PATCH  /api/admin/media/:id             (alt text)
DELETE /api/admin/media/:id
GET    /api/admin/media/:id/usage
```

## Frontend

- Pages: `admin/media.vue`
- Components: `AdminMediaGrid`, `AdminMediaPicker` (modal), `AdminImageUpload`
