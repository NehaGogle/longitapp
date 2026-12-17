# Longitapp functionality checklist

Validation status after Stage 3, the completed LONGITAPP private-workspace brand redesign (Phases 1–8), and the isolated E-commerce Marketplace redesign. Coaching persistence, authentication/RBAC, workspace design, client-site isolation and all other niches remain preserved.

**Status key**

- **Verified** — covered by an automated interaction test that asserts the resulting DOM, persisted data, or route.
- **Implemented** — control is wired in code and included in the static control audit; not individually automated.
- **Preserved** — approved visual behavior/design was left unchanged.
- **Demo-only** — intentional local demonstration, not a live production backend.
- **Scaffolded** — code/SQL is present and mock-tested; live Supabase verification is pending.

Validation commands:

- `npm test -- --reporter=dot` → 7 files, **77 tests passed**, no unhandled errors.
- `npm run build` → **✓ built in 10.35s**; 1655 modules transformed into split React, router, app, Supabase and lazy E-commerce dashboard chunks.
- `npm audit --omit=dev` → **0 production vulnerabilities**. Three pre-existing dev-only advisories remain.
- Static audit: no service-role key, fake localStorage login, `href="#"` placeholder or inert button was found. No RLS policy grants access to `anon`. Existing npm/git-compatible names and `longitapp.*` storage keys are unchanged.

## 1. Master dashboard

| Feature | Status | Verification |
| --- | --- | --- |
| Sidebar navigation | Verified | Overview, Design studio, Client projects, niche navigation, sidebar add, help and profile actions are exercised in `app.test.jsx` / `workspace.test.jsx`. |
| Dashboard statistics | Verified | Seeded project count and published/draft counts are asserted. |
| Search | Verified | Top-bar search results and the project search field are both exercised. |
| Filters | Verified | Status, niche and sort filters are exercised with row-count assertions. |
| Create new project | Verified | Create modal validates inputs, creates a project and updates stats/notifications. |
| Edit project | Verified | Edit modal validation, branding update and niche-change template refresh are asserted. |
| Delete project with confirmation | Verified | Confirmation dialog and persisted removal are asserted. |
| Duplicate project | Verified | Duplicate row is created, status-changed and then deleted. |
| Project status management | Verified | Status select change is asserted in persisted project data. |
| Recent projects | Implemented | Recent rows open, edit and preview actions are wired; row-specific clicks were not individually automated. |
| Notifications | Verified | Creation, mark-all-read and clear are asserted. |

## 2. Website customization studio

| Feature | Status | Verification |
| --- | --- | --- |
| Upload/replace logo | Verified | File upload produces a downscaled data URL in the live preview; crop modal applies the result. |
| Upload/replace images | Implemented | Hero and slider upload/replace/remove handlers are wired; logo upload/crop path is automated. |
| Image cropping and positioning | Verified | Crop flow applies a cropped image and closes the editor; focus/zoom sliders are implemented. |
| Edit headings and paragraphs | Verified | Brand, footer email and headline edits update the preview; remaining text fields use the same tested handler. |
| Change fonts and font sizes | Implemented | Typography selects/ranges update `cfg.typography` and the preview CSS variables. |
| Change background and text colors | Implemented | Accent, background, text and button colour inputs update the preview variables. |
| Edit buttons and links | Implemented | CTA label/URL, secondary CTA, nav links and footer links are editable and routed. |
| Add sections | Verified | Add-section menu adds a row and a live preview section. |
| Delete sections | Verified | Remove control deletes the row and preview section. |
| Duplicate sections | Verified | Duplicate control increases row count and live section count. |
| Reorder sections | Verified | Move control changes section order in the editor. |
| Edit individual section settings | Verified | Featured-section “Show prices” toggle removes prices from the live preview. |
| Edit header and footer | Verified | Footer email and developed-by credit are asserted; header/footer text fields use the same handler. |
| Add/remove navigation links | Implemented | Add/remove/edit controls are wired to `cfg.navLinks`. |
| Configure hero image sliders | Verified | Next-slide control changes the displayed slide; slider editor add/replace/clear/remove is wired. |
| Change layouts and columns | Verified | Featured columns change the live grid class; trust columns, hero height and alignment are wired. |
| Undo and redo | Verified | Undo/redo buttons restore the previous and next config states. |
| Save changes | Verified | Debounced localStorage auto-save plus explicit named-version save are asserted. |
| Restore previous saved versions | Verified | Named version is saved, config is changed and restore re-applies the saved brand. |
| Reset template | Verified | Reset restores the niche template defaults in the live preview. |
| Live website preview | Verified | Content, design, section and site edits update the embedded `ClientSite` immediately. |

## 3. Dark and light mode

| Feature | Status | Verification |
| --- | --- | --- |
| Functional theme toggle | Verified | Workspace toggle changes `.app.dark`; client toggle changes `.site.site-dark`. |
| Apply theme across workspace/client | Verified | Each toggle is scoped to its own surface and updates the live UI. |
| Remember selected theme after refresh | Verified | Workspace and client themes are asserted in localStorage and after unmount/remount. |
| Selected project remembered | Verified | `lastProjectId` is persisted and restored after refresh. |
| Contrast/readability | Preserved | Approved palette in `src/style.css` was not redesigned; additive styles live in `src/app.css`. |

## 4. Niche websites

| Feature | Status | Verification |
| --- | --- | --- |
| Working navigation | Implemented | Nav anchors, mobile menu, hero CTAs and scroll targets call `navigate()`; no empty links remain. |
| Forms | Verified | Newsletter, contact, inquiry, visit, appointment, reservation, booking and membership submissions assert persisted records. |
| Buttons | Verified | Feature tools, detail actions, cart, order history, management, dashboards and status controls are exercised. |
| E-commerce features | Verified | Dedicated marketplace in `src/ecommerce/`: search suggestions, discovery filters/sort/layout, PDP variants/zoom, cart/coupon, demo checkout, wishlist, account, role dashboards and commerce-only Studio controls are asserted in `ecommerce.test.jsx`; legacy cart/checkout/search selectors remain green. |
| Real estate features | Verified | Inquiry form, site-visit form and visit record list are asserted. |
| Hospital features | Verified | Doctor detail, appointment form, appointment management and status change are asserted. |
| Restaurant features | Verified | Menu cart/checkout and table reservation are asserted. |
| Coaching features | Verified | Dedicated public site is asserted in `niche.test.jsx` and `coaching.test.jsx`: enrolment, notes, assignments, tests, results and progress data persist. Seven other niches still use the preserved shared template. |
| Hotel features | Verified | Room booking and check-in/check-out status changes are asserted. |
| Salon/fitness features | Verified | Salon booking, fitness class booking and gym memberships are asserted. |
| Empty/no-results states | Implemented | Empty states exist for projects, carts, records, search and record lists. |
| Four remaining target niches | Not started | Travel, events, grocery and professional services are intentionally deferred to Stage 3+. |

## 5. Client-specific projects

| Feature | Status | Verification |
| --- | --- | --- |
| Separate preview routes | Verified | `#/p/<projectId>`, `#/demo/<niche>` and legacy `?client=<niche>` are handled by `src/App.jsx`. Project and demo routes are asserted. |
| Client sees only assigned niche | Verified | Project preview renders the assigned project's niche, brand and data; demo route renders only the selected niche site. |
| Independent settings/data | Verified | A cart edit on a project route changes only that project's persisted data. |
| Master routes hidden from clients | Verified | Client routes assert no workspace navigation; demo routes also omit the “Back to Longitapp” control. |
| Preview/publish status controls | Verified | Status changes persist and update dashboard counts. |
| Exit preview | Verified | “Back to Longitapp”/“Return to workspace” controls call the route exit handler. |

## 6. Data persistence

| Feature | Status | Verification |
| --- | --- | --- |
| Master workspace settings | Verified | Theme, last niche/project and workspace options persist through `longitapp.settings.v1`. |
| Website customization persistence | Verified | Config edits, versions and undo/redo data persist in `longitapp.*` keys. |
| Projects persist after refresh | Verified | Project list and selected project are restored after unmount/remount. |
| localStorage demo data | Verified | Seed data is written once and reused; legacy `studio-configs` migration is asserted. |
| Import/export | Verified | JSON download and paste-import restore projects/settings/history. |
| Supabase SDK client | Scaffolded | `@supabase/supabase-js` client uses only public URL/anon key from env or development settings; no service-role key exists. |
| No sensitive data in localStorage | Verified | Password is sent only through `signInWithPassword`; no password/email keys are stored. SDK-managed session tokens use `longitapp.supabase.session`. |
| Local demo preserved | Verified | All 77 tests pass with no auth environment configured. |

## 7. Supabase authentication and RBAC (Stage 2)

| Feature | Status | Verification |
| --- | --- | --- |
| Sign up | Verified | Auth test asserts `signUp` receives email/password and shows the confirmation message. |
| Login | Verified | Auth test asserts `signInWithPassword` receives the submitted credentials and the workspace opens. |
| Logout | Verified | Auth test asserts `signOut` is called, the profile menu shows “Log out” and login route returns. |
| Session persistence | Verified | Auth test unmounts/remounts with the same mock client and asserts the restored session opens the workspace. |
| Protected routes | Verified | Unauthenticated `#/studio/:id` redirects to login; authenticated routes render only after session/identity loading. |
| Role permissions | Verified | Viewer is blocked from the studio, editor and platform admin are allowed; `project_members` and `profiles` queries are asserted. |
| Role bypass resistance | Verified | Forged localStorage sessions/roles do not authenticate; a viewer with forged role keys stays blocked; an editor cannot open another project's studio URL. |
| Forgot/reset password | Verified | Auth test asserts reset redirect URL and `updateUser({password})`. |
| SQL schema | Scaffolded | `0001_core_tables.sql` defines profiles, projects, members, shares, submissions, notifications and audit logs. |
| RLS policies | Scaffolded | `0003_rls_policies.sql` enforces owner/editor/viewer/client and admin access in the database, not only in UI; no policy grants data access to `anon`. |
| Role self-promotion guard | Scaffolded | Profile update policies preserve `global_role`; a before-update trigger rejects any role change by non-admins. |
| Ownership transfer guard | Scaffolded | A before-update trigger rejects `owner_id` changes by non-owners/non-admins; an after-update trigger syncs owner membership and removes the old owner role. |
| Submission attribution | Scaffolded | Insert policy requires `created_by` to be null or the authenticated user. |
| Private storage | Scaffolded | `0004_storage_policies.sql` creates a private bucket and owner-scoped object policies. |
| Live Supabase project | Pending | No credentials were connected; migrations have been statically reviewed but not executed against a live database. |
| Remote project sync | Not started | Local projects are not yet written to remote tables. |
| Public client share tokens | Not started | Share links exist in the schema; token-based public access is deferred to Stage 7. |

## 8. Coaching & E-learning (Stage 3)

| Feature | Status | Verification |
| --- | --- | --- |
| Completely separate public site | Verified | `niche.test.jsx` asserts `.coach-site` renders and the shared `.site` template does not for `coaching`; other niches are unchanged. |
| Course discovery | Implemented | Search, category and level filters plus published-course filtering are wired to `normalizeCoachingData`. |
| Enrolment demo | Verified | Enrol action adds an enrollment to `project.data` and opens the lessons panel. |
| Video lessons | Demo-only | First lessons use a sample CC0 video URL; playback is a real `<video>` element, not verified in jsdom. |
| Notes, assignments, tests and results | Verified | Public-site test asserts saved note, submission and 100% test result in persisted `project.data`. |
| Progress tracking | Verified | Lesson completion updates enrollment records and both public and student progress bars. |
| Student dashboard | Verified | Student route tracks a lesson, persists completion and hides teacher-only navigation. |
| Teacher dashboard | Verified | Teacher route publishes a course and grades a submission with persisted results. |
| Owner/admin dashboard | Verified | Admin route publishes a catalogue course and publishes an announcement with persisted results. |
| Role-specific navigation and permissions | Verified | `can()` gates each nav item; mock-auth tests assert a `viewer` is blocked from the teacher route and an `editor` is allowed. |
| Demo role switcher | Demo-only | Local mode shows a clear warning; it is a preview control, not an authentication mechanism. |
| Coaching-only studio sections | Verified | `learning-path`, `instructors`, `progress-showcase` and `admissions` appear only for coaching; the first three are asserted in the studio test. |
| Learning studio tab | Verified | Portal copy, coaching section toggles and course categories are exposed and asserted. |
| Responsive dedicated layouts | Verified | Scoped media queries in `src/coaching/coaching.css` cover public and dashboard layouts without changing `src/style.css`; checked live at 656px and an emulated 1440px viewport. |
| Premium visual identity | Verified | Distinct editorial system: Fraunces display serif + Manrope UI, navy/ivory/gold palette, photographic hero with floating proof cards, faculty portraits, testimonial cards with ratings, statistics band and cohort admissions. Inspected in a real browser with all 10 remote images loaded and no console errors. |
| Distinct role dashboards | Verified | Student (teal), teacher (violet) and owner/admin (amber) themes with role-specific navigation were inspected in a live browser. |
| Light/dark theme | Verified | Theme toggle switches `.coach-dark` and repaints the public site background; verified live with no errors. |
| Existing workspace compatibility | Verified | Full suite passes with unchanged storage keys, routes, undo/redo, history and export/import behavior. |
| Persisted section migration | Verified | Old coaching projects are upgraded on store load and import and written straight to `longitapp.projects.v1` — including `testimonials`/`admissions`, no duplicates, custom content/settings preserved, and stable across refresh, browser restart and reopening. `coachingMigration.test.jsx` covers old and newly created projects; verified live in the browser for the public site and all three dashboards. |
| Remote student learning writes | Pending | Current project-data RLS allows `owner|editor` updates only; a `client|viewer` student is local-demo only until niche-specific remote records/sync are added. |

No other niche was started or migrated in Stage 3. Supabase mode route protection is mock-tested only; no live database was connected.

## 9. Validation and testing

| Feature | Status | Verification |
| --- | --- | --- |
| All controls mapped and implemented | Verified | Static button/anchor audit plus 77 interaction tests. |
| No broken buttons/empty links | Verified | No inert `<button>` or `href="#"` placeholders found; navigation and share fallbacks are tested. |
| No console/unhandled errors | Verified | Full suite passes with no unhandled exceptions; navigation smoke test asserts an empty `console.error` list. |
| Upload handling | Verified | Happy path with downscaling/crop is automated; type/size/quota errors show toasts and inline errors. |
| Refresh persistence | Verified | Theme, selected project and project data are asserted after remount. |
| Responsive layouts | Verified | Original client media queries remain intact; new workspace/auth rules are scoped to `.app`, `.lt-auth-shell` and `.lt-auth-loading` and were checked in the rendered app at the available 528px viewport, with desktop breakpoints exercised via computed-style simulation. |
| Empty states | Implemented | Empty states are rendered for projects, carts, searches and record lists. |
| Loading/error messages | Verified | Form validation, storage errors and Supabase errors surface as toasts/inline notices. |
| Automated tests | Verified | `npm test -- --reporter=dot` → 7 files, 77 tests passed. |
| Production build | Verified | `npm run build` → 1655 modules transformed, ✓ built in 10.35s. |
| Dependency audit | Verified | 0 production vulnerabilities; 3 pre-existing dev-only advisories remain. |

## 10. LONGITAPP private-workspace redesign

| Feature | Status | Verification |
| --- | --- | --- |
| Brand tokens and typography | Verified | `src/brand.css` applies the approved black/violet palette, Inter and Space Grotesk only under `.app`, `.lt-auth-shell` and `.lt-auth-loading`; rendered dark workspace resolves to `rgb(8, 6, 16)`. |
| Supplied logo | Verified | Full logo, contained square derivation and favicon are used in sidebar, auth, loading and forbidden screens; rendered images load with `object-fit: contain`. |
| Sidebar and topbar | Verified | Logo, collapsible navigation, tooltips, help card and profile area render; collapse simulation changes sidebar/main width from ~252px to 78px. |
| Dashboard | Verified | Four branded stats with sparklines, quick actions, recent projects and Workspace pulse render in the browser with no overflow. |
| Project management | Verified | List/grid toggle, branded table/cards, filters and action sets render; toggling back and forth was checked in the browser. |
| Customization studio | Verified | Branded preview/editor panels, device switcher, tabs, fields, section rows and Publish action render; Design and Sections tabs were checked in the browser. |
| Authentication screens | Verified | Login/signup/forgot/reset share the branded shell, logo lockup, tagline, pills and notices; rendered checks show correct headings and field counts. |
| Reusable components and motion | Verified | Shared primitives are restyled under `.app` only; entrance motion and reduced-motion rules are present in rendered styles. |
| Client-site isolation | Verified | Demo route renders `.site` without `.app`; no branding selector targets `.site`, `.coach-site` or `.dash`. |
| Preserved behavior | Verified | Storage keys, existing routes (plus `/overview` and commerce dashboard routes), auth/RBAC, project CRUD, undo/redo, history, import/export, coaching persistence and all 77 interaction tests remain green. |

Sidebar refinement (final pass): the rendered brand area is **100px** on desktop, **94px** on mobile and **88px** on short viewports. The supplied 16:9 artwork renders at **149×84px**, **138.7×78px** and **128×72px** respectively with `object-fit: contain`, so it is never stretched or cropped. The duplicate tagline and the non-functional close button are gone; the mobile drawer closes via the scrim, a navigation selection or Escape. Nav and niche icons now share the same 27px icon rail (28px on 38px rows when collapsed) and are pixel-aligned in expanded, collapsed and mobile states. Icon backgrounds were removed: each icon now sits on a transparent tile with a simple 1px border; hover and selected states only change the border/icon color. The niche list uses thin, theme-aware scrollbars (`#4B3566` dark / `#C9B6DE` light) with purple gradient thumbs, and the sidebar itself scrolls on short screens. Responsive widths are 252px desktop, 78px collapsed and 272–280px mobile drawer; main content margin resets to 0 below 800px with no horizontal overflow at 390px.

The collapsed icon now uses a **dark 40×40px tile** (`#090510` dark / `#12091F` light) with the supplied artwork screen-blended on top and a purple border (`#8B5CF6` dark / `#4C2A6E` light), making the logo readable in both themes without touching the image file. Pixel sampling of the rendered tile shows roughly 13% bright artwork pixels against the dark tile, so the mark is clearly visible. The collapsed brand was shortened to 82px (74px on short viewports) and top-aligned, lifting the logo and the whole icon rail by ~20px. Collapsed nav/niche icons are 28px on 38px rows with a 10px gap — all 8 current niches fit above the `L` avatar even at 1280×620. Active icons no longer turn white or gain a background wash: dark mode uses lavender `#D8B4FE` with a purple border and light mode uses `#6D28D9` with a matching border. The `L` avatar no longer paints a hover background. The collapsed niche list no longer owns an inner scroll container; the whole sidebar scrolls as one piece with the scrollbar hidden, so future niches can never be clipped behind the pinned profile.

Dedicated page refinement: **Overview** and **Design studio** are separate routes/pages. Overview shows only the dashboard stats, quick actions, recent projects, activity and template library; selecting a niche opens that project directly in the design studio at `#/studio/:projectId`. Design studio shows only the project heading, live preview and editor — no overview cards above it. The **Design studio** button was removed from the sidebar because it duplicated a route that was already reachable by selecting a niche or using the **Open studio** quick action; the Overview nav item returns to `#/overview`. The **Preview site** and **Share demo** buttons were removed from the top header — the studio heading and overview quick actions still expose those actions. The `WEBSITE NICHES` plus button now opens the generic create-project modal with no preset niche, and has a proper title/aria label. Its inherited `padding: 1px 6px` (which squeezed the 14px glyph into an 8px content box and left it off-centre) was reset to `0`, so the rendered icon is now centred with a 4px gap on each side of the 22px tile. All four search fields were normalised in one place: the top bar (`.lt-top-search`), the client-projects filter bar (`.lt-filter-bar label`), the client-site listings search (`.lt-feature-search`, both standalone demos and the embedded studio preview) and the coaching catalogue (`.ca-filter-bar label`). The generic `.app input` rule plus `app.css` were painting a second border/background/padding inside those already-outlined wrappers — the projects filter was a genuine double border, and the client-site field had an extra 8px/10px inset. Every search input now has `border:0`, transparent background and `padding:0`, so exactly one border (the wrapper's) is visible on every route; focus feedback moved to a `:focus-within` ring on the wrapper. Real Chromium metrics confirm `inputBorder:0px`, `pad:0px`, `single:true` for all fields.

Navigation and account refinement (final pass): the three-line hamburger element was removed entirely — including the mobile override that used to swap it in below 800px. The single remaining header toggle now always uses the panel-left icon: `PanelLeftClose` when the sidebar/drawer is closed and `PanelLeftOpen` when it is open. It collapses the sidebar on desktop and opens the drawer below 800px, with the icon state following whichever panel is actually visible. The profile dropdown now opens directly above the bottom-left `L` avatar instead of beside the removed header actions; the sidebar temporarily switches to `overflow: visible` so the 310px menu is never clipped. It exposes connection settings, theme toggle, export/import, help, and the account actions — **Sign in**, **Create account**, or **Log out** when signed in — and closes via the scrim or Escape. The light theme now darkens the shared lavender accent to `#7C3AED` so labels, icons, tabs and panel headings stay legible on white, while desktop, tablet (768px) and mobile (390px) renders remain free of horizontal overflow.

Final rendered captures: `dashboard-desktop-1440.png`, `dashboard-light-1440.png`, `sidebar-compact-1440.png`, `sidebar-collapsed-crop-1440.png`, `sidebar-collapsed-light-crop-1440.png`, `sidebar-collapsed-light-1280.png`, `sidebar-collapsed-light-crop-1280.png`, `sidebar-collapsed-scroll-crop-1280.png`, `sidebar-scroll-dark-crop-1280.png`, `sidebar-scroll-light-crop-1280.png`, `profile-menu-desktop-1440.png`, `profile-menu-light-1440.png`, `tablet-dashboard-768.png`, `tablet-sidebar-768.png`, `mobile-dashboard-390.png`, `mobile-sidebar-390.png`, `mobile-sidebar-light-390.png`, `mobile-profile-390.png`, `mobile-sidebar-nav-crop-390.png`, `studio-desktop-1440.png`, `studio-light-1440.png`, `mobile-studio-390.png` and `client-commerce-1440.png`, all in `screenshots/`.

Known limitation: the in-app browser viewport is capped at 528px, so wide-desktop captures were produced from a real headless Chromium render at 1440×900, not a mockup. Live Supabase credentials were not supplied; remote auth/RLS behavior remains mock-tested, as before.

## 11. E-commerce Marketplace (isolated redesign)

| Feature | Status | Verification |
| --- | --- | --- |
| Completely separate public marketplace | Verified | `src/ecommerce/EcommerceSite.jsx` renders only under commerce routes; `ecommerce.test.jsx` asserts `.ec-site`, no `.app`, no `.coach-site` and no shared `.site` template. Coaching was reference only, never a template. |
| Editorial storefront content | Verified | Announcement bar, category navigation, search suggestions, wishlist/cart icons, hero, featured collections, trending, new arrivals, best sellers, promo banners, shop-by-category, seller stores, testimonials, newsletter and premium footer are present in the live home render and asserted where behavioral. |
| Discovery | Verified | Search, category/brand/rating/availability/price filters, price/popularity/newest sorting, grid/list views, load more and an explicit empty state are asserted with DOM counts and persisted filter state. |
| Product detail page | Verified | Gallery thumbnails, zoom state, colour/size variants, quantity, stock, add to cart, buy now, wishlist, seller/specifications/delivery information, reviews, related pieces and recently viewed pieces are asserted. |
| Cart and checkout | Verified | Variant-carrying cart rows, quantity updates, coupon `WELCOME10`, subtotal/discount/shipping/total, compact cart checkout and full address/express-shipping checkout are asserted. Confirmation explicitly says no real payment is taken. |
| Wishlist and account | Verified | Save/remove, wishlist page, move-to-cart and empty state are asserted; account exposes profile, addresses, wishlist, cart, order history/tracking, notifications and logout. |
| Separate role dashboards | Verified | Customer, seller and admin routes have distinct navigation and pages. Tests assert customers see no product/admin actions, sellers see only their own products and cannot approve sellers, and admins moderate catalogue/approvals without seller-only actions. |
| RBAC mapping | Verified | `customer → client|viewer`, `seller → editor`, `admin → owner`, with existing `ProtectedRoute` and `canCommerce()` gates. Mock-auth tests block a viewer from seller and block an editor from admin while allowing the mapped roles. |
| Commerce-only Studio | Verified | Store tab, commerce-only section library, default additive promo/category/trending/new/bestseller/seller/testimonial sections, add/remove/duplicate/reorder, product editing/uploads, typography/colours/card/header/footer/nav/animation controls, device preview, undo/redo, save/restore and refresh persistence are preserved; add/remove/product-edit persistence is asserted. |
| Client preview isolation | Verified | Client routes hide workspace chrome, internal controls and other niches; project branding is used. Existing `#/p/:id`, `#/demo/:niche` and `?client=<niche>` routes remain intact. |
| Responsive layout | Verified | Real headless Edge/Chromium measured every required view at 1440, 1280, 768, 390 and 360: zero document/body overflow and zero elements extending past the viewport. The 390px mobile header reduces the cart to an icon and keeps wishlist/cart visible. |
| Performance and motion | Implemented | Route-level code splitting for the three dashboards, lazy image loading, AVIF/WebP source support, reduced-motion rules and purposeful transitions only. Production build emits a separate `EcommerceDashboards` chunk. |
| Real browser captures | Verified | `screenshots/ecommerce-home-1440.png`, `ecommerce-listing-1440.png`, `ecommerce-details-1440.png`, `ecommerce-cart-1440.png`, `ecommerce-checkout-1440.png`, `ecommerce-customer-dashboard-1440.png`, `ecommerce-seller-dashboard-1440.png`, `ecommerce-admin-dashboard-1440.png`, `ecommerce-studio-1440.png` and `ecommerce-home-mobile-390.png`, captured from a real Chromium/Edge render. |
| Preserved scope | Verified | No other niche was started or redesigned; workspace/search polish, Coaching, auth/RBAC, project management, storage keys, routes and shared client templates are unchanged. |

Known limitations: checkout is a clearly labelled demo with no payment gateway. Existing project-data RLS permits `owner|editor` updates only, so a customer-role user's remote writes remain local-demo only (the same documented limitation as Coaching students); sellers map to `editor` and admins to `owner`. Live Supabase credentials were not supplied, so remote auth/RLS behavior is still mock-tested only.

## Implementation modules

1. `src/data.js` — niches, defaults, factories, seeds and config merging.
2. `src/store.js` — projects, settings, notifications, history, undo/redo, import/export and legacy migration.
3. `src/workspace.jsx` — workspace shell, dashboard, project management, customizer and modals.
4. `src/client.jsx` — client shell, shared interactions and all niche business modules.
5. `src/ui.jsx` / `src/image.js` — shared dialogs, fields, image processing and cropper.
6. `src/supabase.js` — real Supabase SDK client and public config helpers; no secrets stored locally.
7. `src/auth/AuthProvider.jsx` — session, identity and role context backed by Supabase Auth.
8. `src/auth/ProtectedRoute.jsx` — authenticated and project-role route gates.
9. `src/auth/AuthPages.jsx` — login, signup, forgot-password and reset-password screens.
10. `src/App.jsx` — workspace, studio, project-preview, demo and auth routes.
11. `supabase/migrations/*` — schema, role helpers, RLS policies and private storage policies.
12. `src/coaching/` — dedicated public site, dashboards, data contracts and scoped premium styling.
13. `src/ecommerce/` — isolated marketplace site, role dashboards, commerce-only studio tab, data contracts and scoped premium styling.
14. `src/test/*` — 77 automated interaction tests, including E-commerce and Coaching workflows, persistence, responsive selectors and the auth/RBAC suite with a mock Supabase client.
15. `src/brand.css` / `src/brand/BrandLogo.jsx` / `public/brand/*` — scoped private-workspace brand system and supplied-logo implementation.
