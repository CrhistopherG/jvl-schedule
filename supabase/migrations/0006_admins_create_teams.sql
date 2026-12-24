drop function public.create_team(text);

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

alter table public.teams alter column created_by set default auth.uid();

revoke insert on public.teams from anon, authenticated;
grant insert (name) on public.teams to authenticated;

create policy "Admins can create teams"
  on public.teams for insert to authenticated
  with check ((select public.is_admin()));