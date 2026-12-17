-- Security-definer helpers used by RLS policies. Never expose service role keys
-- to the browser; these functions run with the definer's privileges.

create or replace function public.current_user_id() returns uuid
language sql stable as $$
  select auth.uid();
$$;

create or replace function public.is_global_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and global_role = 'platform_admin'
  );
$$;

create or replace function public.is_project_owner(p_project_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects
    where id = p_project_id and owner_id = auth.uid()
  ) or public.is_global_admin();
$$;

create or replace function public.has_project_role(p_project_id uuid, p_roles public.project_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_project_owner(p_project_id)
    or exists (
      select 1 from public.project_members
      where project_id = p_project_id
        and user_id = auth.uid()
        and role = any(p_roles)
    );
$$;

create or replace function public.can_read_project(p_project_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_project_owner(p_project_id)
    or exists (
      select 1 from public.project_members
      where project_id = p_project_id and user_id = auth.uid()
    );
$$;

revoke all on function public.current_user_id() from public;
grant execute on function public.current_user_id() to authenticated, anon;

revoke all on function public.is_global_admin() from public;
grant execute on function public.is_global_admin() to authenticated;

revoke all on function public.is_project_owner(uuid) from public;
grant execute on function public.is_project_owner(uuid) to authenticated;

revoke all on function public.has_project_role(uuid, public.project_role[]) from public;
grant execute on function public.has_project_role(uuid, public.project_role[]) to authenticated;

revoke all on function public.can_read_project(uuid) from public;
grant execute on function public.can_read_project(uuid) to authenticated;
