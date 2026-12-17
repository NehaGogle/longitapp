# Supabase setup

Stage 2 scaffolds the schema and policies; Stage 3 reuses them for the Coaching & E-learning dashboards. No live project is required to run Longitapp locally; without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` the app stays in local demo mode.

## Apply migrations

1. Create a Supabase project.
2. Copy `.env.example` to `.env` and fill in the public URL and anon key.
3. Apply the migrations in order with the SQL editor or Supabase CLI:
   - `0001_core_tables.sql`
   - `0002_role_helpers.sql`
   - `0003_rls_policies.sql`
   - `0004_storage_policies.sql`
4. Enable email authentication in **Authentication → Providers**.
5. Add your site URL and `#/reset-password` redirect URL under **Authentication → URL Configuration**.

## What is included

- `profiles` with `user` and `platform_admin` global roles.
- `projects`, `project_members`, `share_links`, `project_submissions`, `notifications`, `audit_logs`.
- Owner membership is added automatically when a project is created.
- RLS restricts projects to owners, assigned members and platform admins.
- Profile updates cannot change `global_role`; a trigger also blocks self-promotion to `platform_admin`.
- Project `owner_id` cannot be changed by editors; a trigger keeps owner membership in sync on valid transfers.
- Private `project-assets` bucket with owner-scoped object paths and signed URLs.

## Coaching role mapping (Stage 3)

The coaching dashboards do not introduce a second auth system. They map to the existing project roles enforced by `ProtectedRoute` and RLS:

| Coaching role | Supabase project role | Dashboard access |
| --- | --- | --- |
| Student | `client` or `viewer` | Lessons, notes, assignments, tests and results UI |
| Teacher | `editor` | Course builder, lessons, submissions and results |
| Owner / Admin | `owner` | Catalogue, announcements and role overview |

`platform_admin` continues to bypass project-role checks through the existing guard. In local demo mode all three dashboards are previewed through clear role links; those links are **not** an access-control mechanism.

## What is not included yet

- Client share-token policies and cross-browser public previews (Stage 7).
- Niche-specific remote learning-record tables or sync. Coaching learning records (lessons, notes, assignments, results, newsletter signups and cohort applications) currently live in `projects.data`; the existing `projects_update_editors` policy permits `owner|editor` updates only, so a `client|viewer` student cannot persist those mutations remotely until a dedicated path is added.
- Remote sync of local workspace data (Stage 7).

## Admin AI editor

**Quick edits** work in the browser. The model-backed option uses the `admin-assistant` Edge Function. After applying the existing migrations, deploy that function to the configured project and set `OPENAI_API_KEY` as an Edge Function secret. The default model is `gpt-4.1-mini`. Set the server-only `OPENAI_ADMIN_MODEL` secret to use another model that supports Responses API Structured Outputs. Set `VITE_ADMIN_AI_ENABLED=true` in the frontend environment after the function is available.

The function checks the signed-in user's owner or editor access on Supabase projects. Platform admins can request model suggestions for sample and browser-local projects. Requests contain the edit instruction and editable presentation values. The browser applies a validated change set to the current website only after confirmation, using the existing project storage. Keep the OpenAI key in the server environment.

## Verification status

The policies were statically inspected; no RLS policy grants access to `anon`, and all cross-user tables use `auth.uid()`-scoped predicates. Application tests cover frontend role gates with a mock client, including a viewer blocked from the teacher dashboard and an editor allowed into it. A live Supabase project has not been connected, so SQL policies and triggers have **not** been executed against a real database.

Never add a service-role key to `.env`, frontend code, or browser storage.
