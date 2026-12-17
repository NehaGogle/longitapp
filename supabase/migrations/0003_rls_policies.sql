-- Row Level Security. React role gates hide controls; these policies are the
-- actual security boundary.

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.share_links enable row level security;
alter table public.project_submissions enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.profiles from anon;
revoke all on public.projects from anon;
revoke all on public.project_members from anon;
revoke all on public.share_links from anon;
revoke all on public.project_submissions from anon;
revoke all on public.notifications from anon;
revoke all on public.audit_logs from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_members to authenticated;
grant select, insert, update, delete on public.share_links to authenticated;
grant select, insert, update, delete on public.project_submissions to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select on public.audit_logs to authenticated;

-- profiles
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_global_admin());

-- A user may edit their own profile, but global_role is privileged. Splitting
-- the policy by old/new role prevents self-promotion to platform_admin.
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() and global_role = 'user')
  with check (id = auth.uid() and global_role = 'user');

drop policy if exists profiles_update_admin_self on public.profiles;
create policy profiles_update_admin_self on public.profiles
  for update to authenticated
  using (id = auth.uid() and global_role = 'platform_admin')
  with check (id = auth.uid() and global_role = 'platform_admin');

-- projects
drop policy if exists projects_select_members on public.projects;
create policy projects_select_members on public.projects
  for select to authenticated
  using (public.can_read_project(id));

drop policy if exists projects_insert_owner on public.projects;
create policy projects_insert_owner on public.projects
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists projects_update_editors on public.projects;
create policy projects_update_editors on public.projects
  for update to authenticated
  using (public.has_project_role(id, array['owner','editor']::public.project_role[]))
  with check (public.has_project_role(id, array['owner','editor']::public.project_role[]));

drop policy if exists projects_delete_owner on public.projects;
create policy projects_delete_owner on public.projects
  for delete to authenticated
  using (public.is_project_owner(id));

-- project_members
drop policy if exists members_select on public.project_members;
create policy members_select on public.project_members
  for select to authenticated
  using (public.is_project_owner(project_id) or user_id = auth.uid());

drop policy if exists members_insert_owner on public.project_members;
create policy members_insert_owner on public.project_members
  for insert to authenticated
  with check (public.is_project_owner(project_id));

drop policy if exists members_update_owner on public.project_members;
create policy members_update_owner on public.project_members
  for update to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

drop policy if exists members_delete_owner on public.project_members;
create policy members_delete_owner on public.project_members
  for delete to authenticated
  using (public.is_project_owner(project_id));

-- share links are managed only by project owners/admins. Public client access
-- is added in Stage 7 with token-aware policies.
drop policy if exists share_links_owner on public.share_links;
create policy share_links_owner on public.share_links
  for all to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

-- submissions are insert-only for assigned client/editor/owner roles.
-- Anonymous insert via signed share token is added in Stage 7.
drop policy if exists submissions_select_members on public.project_submissions;
create policy submissions_select_members on public.project_submissions
  for select to authenticated
  using (public.can_read_project(project_id));

drop policy if exists submissions_insert_assigned on public.project_submissions;
create policy submissions_insert_assigned on public.project_submissions
  for insert to authenticated
  with check (
    public.has_project_role(project_id, array['client','editor','owner']::public.project_role[])
    and (created_by is null or created_by = auth.uid())
  );

-- notifications
drop policy if exists notifications_select_self on public.notifications;
create policy notifications_select_self on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_update_self on public.notifications;
create policy notifications_update_self on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists notifications_delete_self on public.notifications;
create policy notifications_delete_self on public.notifications
  for delete to authenticated
  using (user_id = auth.uid());

-- audit logs are read-only for platform admins. Writes use a service-role helper
-- or a future security-definer function.
drop policy if exists audit_logs_admin_read on public.audit_logs;
create policy audit_logs_admin_read on public.audit_logs
  for select to authenticated
  using (public.is_global_admin());
