-- Private project asset storage. Paths must start with the owner's user id:
-- <owner_id>/<project_id>/<type>/<file>.

insert into storage.buckets (id, name, public, file_size_limit)
values ('project-assets', 'project-assets', false, 12582912)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit;

drop policy if exists project_assets_select_own on storage.objects;
create policy project_assets_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'project-assets'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_global_admin())
  );

drop policy if exists project_assets_insert_own on storage.objects;
create policy project_assets_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists project_assets_update_own on storage.objects;
create policy project_assets_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'project-assets'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_global_admin())
  )
  with check (
    bucket_id = 'project-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists project_assets_delete_own on storage.objects;
create policy project_assets_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'project-assets'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_global_admin())
  );
