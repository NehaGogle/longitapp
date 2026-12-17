-- Longitapp core schema. Run with the Supabase SQL editor or `supabase db push`.
-- This migration is safe to re-run.

create extension if not exists pgcrypto;

do $$ begin
  create type public.global_role as enum ('user', 'platform_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_role as enum ('owner', 'editor', 'viewer', 'client');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum ('draft', 'preview', 'published');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  global_role public.global_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  niche_id text not null,
  client_brand text,
  client_email text,
  status public.project_status not null default 'draft',
  config jsonb not null default '{}'::jsonb,
  data jsonb not null default '{}'::jsonb,
  share_token uuid unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_niche_id_check check (niche_id in (
    'commerce', 'property', 'clinic', 'restaurant',
    'coaching', 'hotel', 'salon', 'fitness',
    'travel', 'events', 'grocery', 'professional'
  ))
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.project_role not null,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.share_links (
  token uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  role public.project_role not null default 'client',
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  submission_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null,
  type text not null default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  project_id uuid references public.projects(id) on delete cascade,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_owner_id_idx on public.projects(owner_id);
create index if not exists projects_updated_at_idx on public.projects(updated_at desc);
create index if not exists project_members_user_id_idx on public.project_members(user_id);
create index if not exists share_links_project_id_idx on public.share_links(project_id);
create index if not exists submissions_project_id_idx on public.project_submissions(project_id);
create index if not exists notifications_user_id_idx on public.notifications(user_id, created_at desc);

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.add_project_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (project_id, user_id) do nothing;
  return new;
end $$;

drop trigger if exists projects_add_owner on public.projects;
create trigger projects_add_owner after insert on public.projects
for each row execute function public.add_project_owner();

-- Defense in depth: RLS policies also reject these changes, but triggers keep
-- the invariant even if a future policy is edited incorrectly.
create or replace function public.prevent_profile_role_escalation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.global_role is distinct from old.global_role then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and global_role = 'platform_admin'
    ) then
      raise exception 'Only platform admins can change global roles';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation before update on public.profiles
for each row execute function public.prevent_profile_role_escalation();

create or replace function public.prevent_project_owner_transfer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is distinct from old.owner_id then
    if not (
      old.owner_id = auth.uid()
      or exists (
        select 1 from public.profiles
        where id = auth.uid() and global_role = 'platform_admin'
      )
    ) then
      raise exception 'Only project owners or platform admins can transfer ownership';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists projects_prevent_owner_transfer on public.projects;
create trigger projects_prevent_owner_transfer before update on public.projects
for each row execute function public.prevent_project_owner_transfer();

create or replace function public.sync_project_owner_membership() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is distinct from old.owner_id then
    insert into public.project_members (project_id, user_id, role)
    values (new.id, new.owner_id, 'owner')
    on conflict (project_id, user_id) do update set role = 'owner';

    delete from public.project_members
    where project_id = new.id and user_id = old.owner_id and role = 'owner';
  end if;
  return new;
end $$;

drop trigger if exists projects_sync_owner_membership on public.projects;
create trigger projects_sync_owner_membership after update on public.projects
for each row execute function public.sync_project_owner_membership();
