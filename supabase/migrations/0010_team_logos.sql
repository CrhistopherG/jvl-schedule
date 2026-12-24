-- Carpeta pública: solo PNG de hasta 512 KB
insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('team-logos', 'team-logos', true, 524288, array['image/png']);

-- Guarda la ruta del logo y devuelve la anterior
create function public.set_team_logo(target_team uuid, new_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_path text;
begin
  if not public.can_manage_team(target_team) then
    raise exception 'not_authorized';
  end if;
  if new_path is not null and new_path not like target_team::text || '/%' then
    raise exception 'invalid_path';
  end if;

  select logo_path into old_path
  from public.teams where id = target_team for update;

  update public.teams set logo_path = new_path where id = target_team;
  return old_path;
end;
$$;

revoke execute on function public.set_team_logo(uuid, text) from public, anon;
grant execute on function public.set_team_logo(uuid, text) to authenticated;

create policy "Team managers can upload logos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'team-logos'
    and public.can_manage_team(((storage.foldername(name))[1])::uuid)
  );

create policy "Team managers can delete logos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'team-logos'
    and public.can_manage_team(((storage.foldername(name))[1])::uuid)
  );

create policy "Authenticated users can read logos"
  on storage.objects for select to authenticated
  using (bucket_id = 'team-logos');