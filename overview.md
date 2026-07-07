# 📘 Chaitanya Photo Club (CPC) - Platform Overview & Codebase Directory

This document details the architectural design, feature logic, and a complete file-by-file walkthrough of the **Chaitanya Photo Club (CPC)** application.

---

## 🏗️ 1. Core Feature Architectures & Logic

### A. Google Drive Synchronization Engine
Instead of utilizing expensive cloud storage bandwidth or uploading heavy files directly to a database, CPC uses **Google Drive** as its primary storage provider. The sync engine operates as follows:
1. **Google Service Account Authentication:** The server initializes a Google Drive client via a Google Cloud Service Account Email and Private Key (`src/lib/drive/client.ts`). The service account must be invited as a "Viewer" to the parent Google Drive folder.
2. **Recursive Traversal:** The sync engine (`src/lib/drive/drive.service.ts`) recursively walks through the Google Drive folder hierarchies. If it encounters a folder (MIME type `application/vnd.google-apps.folder`), it recurses and appends the path names as subfolder paths.
3. **EXIF & Image Metadata Extraction:** For every image file, the Google API returns metadata including dimensions (width/height), file size (bytes), and EXIF properties (`cameraMake`, `cameraModel`, and photo capture timestamp).
4. **Non-Destructive Reconciliation:** The engine pulls all existing photos for that event from the Supabase database and reconciles them against the Drive list:
   - **Upsert:** Newly found or modified files are upserted into the database.
   - **Missing Flag:** If a photo is in the database but no longer in the active Google Drive folder (e.g., due to temporary API errors or manual movements), it is not deleted. Instead, it is marked as `missing` in the sync report. This prevents accidental deletion of galleries due to temporary Google Drive API hiccups.
5. **Deduplication:** The sync engine tracks MD5 checksums (`md5Checksum`) returned by Google Drive to identify duplicate image uploads and reports them to the administrator.

### B. Same-Origin Media Streaming Proxy
To serve high-resolution downloads securely and count download metrics accurately, CPC uses a same-origin proxy route (`src/app/api/photos/[photoId]/download/route.ts`):
1. **Security:** Visitors never see the underlying Google Drive sharing URLs, preventing direct leakage and scraping of the drive folders.
2. **Stream Piping:** Next.js Route Handlers fetch the photo from Google Drive as a Node `Readable` stream, wrap it in a Web `ReadableStream`, and pipe it directly to the response context.
3. **Database Counter Update:** Upon receiving the download request, the proxy calls security-defined database RPC triggers to atomically increment the download metrics for both the specific photo and the parent event.
4. **Filename Preservation:** The proxy parses the relative filename (e.g. `SportsDay/Volleyball_01.jpg`) and sets the `Content-Disposition` header to force the browser to download the file using its clean original filename.

### C. Client-Side Parallel Batch ZIP Downloader
To allow visitors to download multiple photos or entire galleries in one batch, CPC uses a client-side packaging utility (`src/lib/utils/download.ts`):
1. **Parallel Chunking:** It downloads files in parallel chunks of `4` (`CONCURRENCY = 4`) to prevent network congestion, browser memory bloat, and API rate limits.
2. **De-duplication:** It checks for identical file names in the batch and appends counter suffixes (e.g. `photo.jpg` -> `photo_1.jpg`) to avoid collisions inside the ZIP file.
3. **JSZip Archiving:** Raw image blobs are written into a virtual ZIP file, compressed, and downloaded directly using browser `ObjectURL` allocation.

### D. Scroll Animation & Smooth Scroll Layouts
The public interface utilizes a premium dark-mode transition aesthetic centered around smooth animation states:
1. **Inertial Smooth Scrolling:** Powered by **Lenis** (`src/components/public/LenisProvider.tsx`), smooth scroll interpolation is applied globally to public views to allow scroll-driven animations to feel natural.
2. **Staggered Text Reveals:** Using GSAP ScrollTrigger and custom CSS clip-paths (`src/components/public/AnimatedTextLines.tsx`), headers and description text blocks are split and animated upwards from behind clipping boundaries as they enter the viewport.
3. **Dynamic Theme Wrappers:** A custom public layout coordinates transitions between theme values (`white`, `black`, `sageGreen`, `darkMauve`), adjusting text and background colors fluidly.

### E. Database Layer & Relational Security
The Supabase PostgreSQL database enforces strict isolation through Row Level Security (RLS) policies:
1. **Admin Authorization:** Administrative mutations (insert, update, delete) are verified using a helper function `requireCoreCommittee()` that checks the authenticated user's ID against the `members` database table where `is_core_committee = true`.
2. **Role Segmentation:** Event roles are split into four distinct junction tables (e.g., `event_photography_team` vs. `event_photography_core_committee`). This separates planning/coordination leads from general coverage contributors.
3. **Security Definer RPCs:** Public anonymous users cannot modify any database records. To allow views and downloads counts to increment, specific `SECURITY DEFINER` database RPC triggers are registered (`db/migrations/0003_counter_rpcs.sql`), allowing limited counters to bypass general RLS checks under restricted caller credentials.

---

## 📁 2. File-by-File Walkthrough

Below is a breakdown of every file tracked in the `cpc-app` codebase:

### ⚙️ Root Configuration Files
* [`.env.example`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/.env.example): Template for local environment variables (Google Service Account credentials, Supabase keys, root folder IDs).
* [`.eslintrc.json`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/.eslintrc.json): Configuration rules for the ESLint code linter.
* [`.gitattributes`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/.gitattributes): Specifies path attributes for git (e.g. line-ending normalization).
* [`.gitignore`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/.gitignore): Directories and files excluded from version control (e.g. `node_modules`, `.next`, `.env`).
* [`README.md`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/README.md): Basic documentation file.
* [`description.md`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/description.md): Detailed architectural description of the application.
* [`setup.md`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/setup.md): Complete guidelines for setting up and deploying the platform.
* [`next-env.d.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/next-env.d.ts): TypeScript declarations for Next.js features.
* [`next.config.js`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/next.config.js): Custom settings for Next.js compiling, including whitelisting Google Drive thumbnails and domains for image optimization.
* [`package.json`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/package.json): Defines app metadata, run scripts (`dev`, `build`, `start`), and dependencies (`jszip`, `gsap`, `three`, `@supabase/supabase-js`, `lenis`).
* [`postcss.config.js`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/postcss.config.js): Configurations for PostCSS compiling.
* [`tailwind.config.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/tailwind.config.ts): Overrides brand fonts (`Amiamie`, `Amiamie-Round`) and colors (`sageGreen`, `darkMauve`) for theme synchronization.
* [`tsconfig.json`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/tsconfig.json): Compiler configurations for TypeScript.
* [`test-check-photos.js`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/test-check-photos.js): Utility script to test photo database connections and EXIF indexing.
* [`test-check-relation.js`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/test-check-relation.js): Verification script for validating member-to-event junction table relations.
* [`test-check-user-event.js`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/test-check-user-event.js): Validates relation records between administrative users and event creation logs.

### 🗄️ Database Migrations (`db/migrations/`)
* [`0001_init.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0001_init.sql): Schema definition setting up tables (`members`, `events`, `photos`, and junction assignments), enums, indexes, and automatic timestamp triggers.
* [`0002_analytics_views.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0002_analytics_views.sql): Sets up SQL view tables (`member_analytics`, `club_analytics`, `event_analytics`) for tracking platform engagement metrics.
* [`0003_counter_rpcs.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0003_counter_rpcs.sql): Implements `SECURITY DEFINER` database functions to safely increment view and download counts from public clients.
* [`0004_tags_rpc.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0004_tags_rpc.sql): Registers helper query functions for fetching categories and event tags.
* [`0005_drop_member_analytics.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0005_drop_member_analytics.sql): Migration cleanup script for adjusting analytics view columns.
* [`0006_gallery_filters_and_team_public.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0006_gallery_filters_and_team_public.sql): Exposes photography team member details in public event lists for display.
* [`0007_viewer_rls_policies.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0007_viewer_rls_policies.sql): Grants public select rights on published events, photos, and team assignments.
* [`0008_linter_fixes.sql`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/db/migrations/0008_linter_fixes.sql): Resolves minor database linter warnings.

---

### 🌐 Server Pages & APIs (`src/app/`)
* [`globals.css`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/globals.css): Global Tailwind overrides and style variables.
* [`layout.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/layout.tsx): Top-level layout that injects fonts, theme selectors, and the React Query wrapper.
* [`robots.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/robots.ts): Dynamic `robots.txt` generator outlining page crawling policies.
* [`sitemap.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/sitemap.ts): Dynamic XML sitemap mapping all public URLs for search engines.
* [`middleware.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/middleware.ts): Middleware verifying Supabase session cookies to protect `/admin` routes.

#### 🔒 Admin Panel Views (`src/app/(admin)/admin/`)
* [`layout.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/layout.tsx): Navigation sidebar wrapper and session validator for admin paths.
* [`page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/page.tsx): Main admin page showing quick stats, database health, and recent operations.
* [`analytics/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/analytics/page.tsx): Portal rendering charts for upload trends, member activity, and event storage usage.
* [`drive/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/drive/page.tsx): Drive validation page enabling administrators to run global synchronization commands.
* [`events/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/events/page.tsx): Event table manager displaying status (`draft`, `published`, `archived`) and photo stats.
* [`events/new/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/events/new/page.tsx): Empty form to create a new photography event entry.
* [`events/[eventId]/edit/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/events/%5BeventId%5D/edit/page.tsx): Form editor for managing event titles, descriptions, slugs, Drive folder bindings, and team assignments.
* [`gallery/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/gallery/page.tsx): Grid panel selecting specific events for gallery configuration.
* [`gallery/[eventId]/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/gallery/%5BeventId%5D/page.tsx): Photo manager allowing admins to delete files or toggle individual image publishing states.
* [`settings/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/settings/page.tsx): System configs and account management page.
* [`tags/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/tags/page.tsx): UI manager for creating and editing categories and tag filters.
* [`team/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/team/page.tsx): Roster page managing junior/senior coordinators and members.
* [`team/new/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/team/new/page.tsx): Form interface to add a new member.
* [`team/[memberId]/edit/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(admin)/admin/team/%5BmemberId%5D/edit/page.tsx): Editor to update member names, positions, statuses, and core flags.

#### 👥 Public Pages (`src/app/(public)/`)
* [`layout.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/layout.tsx): Public navigation layout incorporating headers, footer, and custom GSAP smooth theme wrappers.
* [`page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/page.tsx): Home landing page showcasing three-dimensional canvas planets, hero cards, works overview, and leadership.
* [`admin-login/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/admin-login/page.tsx): Clean credentials login form using Supabase Authentication.
* [`events/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/events/page.tsx) / [`events/loading.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/events/loading.tsx): Public gallery directory sorted by categories and academic years.
* [`gallery/[eventId]/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/gallery/%5BeventId%5D/page.tsx) / [`gallery/[eventId]/loading.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/gallery/%5BeventId%5D/loading.tsx): Gallery display page rendering the photo masonry grid, folder hierarchies, and download bars.
* [`timeline/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/timeline/page.tsx) / [`timeline/loading.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/timeline/loading.tsx): Interactive chronologically sorted timeline of events.
* [`archive/page.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/archive/page.tsx) / [`archive/loading.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/archive/loading.tsx): Archive portal displaying historic photography logs.
* [`error.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/error.tsx): Global client-side error fallback UI.
* [`not-found.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/(public)/not-found.tsx): Custom 404 page for missing routes.

#### ⚡ API Route Handlers (`src/app/api/`)
* [`api/drive/sync/route.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/api/drive/sync/route.ts): Accepts an `eventId` parameter to fetch and reconcile photos for a specific event.
* [`api/drive/sync-all/route.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/api/drive/sync-all/route.ts): Reconciles photos for all registered events concurrently.
* [`api/drive/sync-public/route.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/api/drive/sync-public/route.ts): Admin-authorized public action endpoint triggering an event sync.
* [`api/drive/validate/route.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/api/drive/validate/route.ts): Performs sanity checks to ensure folder accessibility.
* [`api/photos/[photoId]/download/route.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/app/api/photos/%5BphotoId%5D/download/route.ts): Same-origin streaming download proxy mapping file payloads.

---

### 🧩 Components (`src/components/`)
* [`query-provider.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/query-provider.tsx): Standard React Query Client wrapper.
* [`theme-provider.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/theme-provider.tsx): Provides theme state (light/dark) using `next-themes`.

#### 🔒 Admin Components (`src/components/admin/`)
* [`admin-sidebar.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/admin-sidebar.tsx): Collapsible navigation panel for administrative sections.
* [`delete-event-button.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/delete-event-button.tsx): Dialog trigger to safely delete an event.
* [`delete-member-button.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/delete-member-button.tsx): Dialog trigger to safely delete a member.
* [`drive-sync-panel.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/drive-sync-panel.tsx): Event-level console providing validation messages and sync actions.
* [`event-form.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/event-form.tsx): Unified React Hook Form validation layout for creating/modifying events.
* [`event-tag-picker.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/event-tag-picker.tsx): Multi-select pill selector for event classification tags.
* [`form-field.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/form-field.tsx): Reusable component grouping input fields, labels, and error messages.
* [`gallery-manager.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/gallery-manager.tsx): Interactive photo grid supporting batch selections and visibility overrides.
* [`global-drive-sync.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/global-drive-sync.tsx): Toolbar trigger running global synchronization scans.
* [`member-form.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/member-form.tsx): Form interface enforcing validations for member properties.
* [`stat-card.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/stat-card.tsx): UI widget displaying numeric values (e.g. file size, download metrics).
* [`tag-manager.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/tag-manager.tsx): Interactive tag list allowing fast addition/removal of database filters.
* [`team-assignments.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/team-assignments.tsx): Form widget for allocating organizers and editing staff to events.
* [`uploads-chart.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/admin/analytics/uploads-chart.tsx): Monthly upload frequency chart.

#### 👥 Public Components (`src/components/public/`)
* [`AnimatedHeaderSection.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/AnimatedHeaderSection.tsx): Layout segment utilizing clip-path masks to transition text blocks.
* [`AnimatedTextLines.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/AnimatedTextLines.tsx): Reveals text paragraphs line-by-line using GSAP ScrollTrigger.
* [`LenisProvider.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/LenisProvider.tsx): Global wrapper providing inertial smooth scrolling.
* [`Marquee.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/Marquee.tsx): Moving horizontal marquee component.
* [`Planet.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/Planet.tsx): Renders a revolving three-dimensional GLTF planet model using React Three Fiber.
* [`event-card.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/event-card.tsx): Card component showing event titles, covers, and dates.
* [`event-detail-grid.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/event-detail-grid.tsx): Renders event date, department, and category metadata in columns.
* [`event-filters.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/event-filters.tsx): Dropdown filter selectors for public list pages.
* [`event-grid-skeleton.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/event-grid-skeleton.tsx): Tailwind skeleton loader representing cards.
* [`event-team-section.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/event-team-section.tsx): Renders coordinators and editors assigned to a public event.
* [`events-folder-browser.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/events-folder-browser.tsx): Traversal breadcrumb browser enabling navigation of nested drive folder layers.
* [`events-page-client.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/events-page-client.tsx): Manages selection states and filtering on the public events catalog.
* [`gallery-client.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/gallery-client.tsx): Dynamic gallery coordinator rendering photo grid layouts and lightboxes.
* [`gallery-toolbar.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/gallery-toolbar.tsx): Floating widget allowing selection, batch downloads, slideshow, and link sharing.
* [`hero-section.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/hero-section.tsx): Page header with text reveal effects.
* [`home-about.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-about.tsx): Landing section presenting club values.
* [`home-contact.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-contact.tsx) / [`home-contact-summary.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-contact-summary.tsx): UI sections for contact requests.
* [`home-hero.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-hero.tsx): Interactive landing hero containing animations and scroll anchors.
* [`home-leadership.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-leadership.tsx): Vertical profile sliders showing current core members.
* [`home-services.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-services.tsx) / [`home-service-summary.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-service-summary.tsx): Visual sections highlighting the photography services offered by the club.
* [`home-works.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/home-works.tsx): Horizontal featured galleries block that reveals items as you scroll.
* [`photo-lightbox.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/photo-lightbox.tsx) / [`photo-lightbox-caption.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/photo-lightbox-caption.tsx): Lightbox overlay integrating zoom, slideshow triggers, and custom EXIF details displays.
* [`public-footer.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/public-footer.tsx): Footer showing brand logo, copyright, and social media links.
* [`public-nav.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/public-nav.tsx): Responsive header and collapsable viewport menu drawer.
* [`share-dialog.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/share-dialog.tsx): Copyable URL and share configurations dialog.
* [`sync-button.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/sync-button.tsx): Admin shortcut button to trigger synchronization.
* [`timeline-client.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/public/timeline-client.tsx): Client orchestrator rendering event timelines.

#### 🔄 Shared Components (`src/components/shared/` & `src/components/ui/`)
* [`empty-state.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/shared/empty-state.tsx): Simple text placeholder UI when search queries return empty.
* Base shadcn primitives: [`badge.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/ui/badge.tsx), [`button.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/ui/button.tsx), [`input.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/ui/input.tsx), [`select.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/ui/select.tsx), [`skeleton.tsx`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/components/ui/skeleton.tsx).

---

### 📚 Libraries & Utilities (`src/lib/`)
* [`utils.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/utils.ts): Tailwind spacing mergers (`cn`) and text Slugify formatters.

#### 🔧 Server Actions (`src/lib/actions/`)
* [`events.actions.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/actions/events.actions.ts): Admin Server Actions for creating, updating, and deleting events, and selecting covers.
* [`members.actions.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/actions/members.actions.ts): Admin Server Actions for writing and deleting club members.
* [`photos.actions.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/actions/photos.actions.ts): Admin Server Actions for deleting photos or modifying publishing states.
* [`tags.actions.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/actions/tags.actions.ts): Admin Server Actions for registering or deleting categorical tags.
* [`team-assignments.actions.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/actions/team-assignments.actions.ts): Admin Server Actions updating team allocation mappings.

#### 🤖 AI Integration (`src/lib/ai/`)
* [`index.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/ai/index.ts): Initialization hooks for project-specific AI utility features.
* [`types.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/ai/types.ts): Data models and type overrides for AI modules.

#### 🔑 Authentication Checks (`src/lib/auth/`)
* [`require-admin.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/auth/require-admin.ts): Validates if the active session user has administrator privileges (`is_core_committee = true`).

#### ☁️ Google Drive Connectors (`src/lib/drive/`)
* [`client.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/drive/client.ts): Google OAuth authenticator returning the authorized `drive` client.
* [`drive.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/drive/drive.service.ts): Walk routines traversing folder nodes, reading EXIF streams, and saving images.

#### 📊 Database Service Handlers (`src/lib/services/`)
* [`activity-logs.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/services/activity-logs.service.ts): Records operations like `gallery_published` and `photos_synced` to `activity_logs`.
* [`analytics.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/services/analytics.service.ts): Aggregates stats and calculates monthly uploads data.
* [`events.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/services/events.service.ts): Queries and filters lists of public events.
* [`members.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/services/members.service.ts): Fetches lists of active and inactive club coordinators.
* [`photos.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/services/photos.service.ts): Pulls photo grids, views, and downloads for single galleries.
* [`tags.service.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/services/tags.service.ts): Queries all registered tags.

#### 🔌 Supabase Client Setup (`src/lib/supabase/`)
* [`client.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/supabase/client.ts): Next.js Client Component Supabase interface.
* [`server.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/supabase/server.ts): Server-side Supabase client builder reading request cookies.
* [`public.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/supabase/public.ts): Public anonymous-only Supabase config.

#### 💾 General Utilities (`src/lib/utils/`)
* [`download.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/utils/download.ts): Orchestrates parallel zip builds (`JSZip`) and browser save operations.

#### ✏️ Input Validators (`src/lib/validators/`)
* [`event-form.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/validators/event-form.ts): Zod schema for validating event title, date, folder, and status inputs.
* [`event-search.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/validators/event-search.ts): Zod query validator for public searches.
* [`member-form.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/lib/validators/member-form.ts): Zod validation configuration for names and email properties.

---

### 🗃️ Global State Stores (`src/store/` & `src/types/`)
* [`favorites-store.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/store/favorites-store.ts): Zustand local storage store allowing visitors to favorite photos.
* [`selection-store.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/store/selection-store.ts): Zustand store maintaining selected photos lists.
* [`database.ts`](file:///c:/Users/ifrah/Desktop/cpc/cpc-app/src/types/database.ts): Auto-generated database schema definitions mapping Postgres tables directly to TypeScript interfaces.
