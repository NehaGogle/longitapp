# Longitapp

**Work in Progress** · Longitapp is actively under development. This repository showcases the current demo.

Longitapp is a multi-niche website studio for building and managing branded client websites. It includes a shared workspace, a customization editor, standalone industry demos, and dedicated client admin dashboards.

## What you can try

- Create, duplicate, export, and preview client website projects from the workspace.
- Customize branding, layouts, content, navigation, and hero sliders in the studio.
- Explore e-commerce, real estate, hospital, clinic, café and restaurant, coaching and e-learning, hotel and resort, salon and beauty, and gym and fitness demos.
- Open a client admin dashboard from **Website administration** to manage niche-specific demo workflows and make website edits with the AI editor's browser-based Quick Edits.
- Try sample workflows such as shopping carts, property enquiries, appointments, reservations, coaching lessons, and memberships.

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The default demo runs with sample data and saves edits in your browser.

| Route | Opens |
| --- | --- |
| `#/` | Longitapp workspace |
| `#/?view=admin` | Website administration |
| `#/studio/<projectId>` | Website customization studio |
| `#/demo/<niche>` | Standalone industry demo, such as `#/demo/clinic` |
| `#/admin/<niche>` | Admin dashboard for an industry demo |
| `#/admin/<niche>/<projectId>` | Admin dashboard for a client project |
| `#/p/<projectId>` | Client website preview |

## Development status

Cloud data sync, hosted client publishing, and production payments are in development. Supabase authentication, migrations, and the optional model-backed admin assistant require a configured backend. See the [Supabase setup guide](supabase/README.md).

```sh
npm test
npm run build
```
