grant select on public.teams, public.team_members to authenticated;

create policy "Authenticated users can read teams"
  on public.teams for select to authenticated using (true);

create policy "Authenticated users can read team members"
  on public.team_members for select to authenticated using (true);

alter table public.teams
  add constraint teams_name_length check (char_length(name) between 2 and 40);

create unique index teams_name_lower_key on public.teams (lower(name));

create function public.create_team(team_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_team_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.teams (name, created_by)
  values (btrim(team_name), auth.uid())
  returning id into new_team_id;

  insert into public.team_members (team_id, profile_id, role)
  values (new_team_id, auth.uid(), 'captain');

  return new_team_id;
end;
$$;

revoke execute on function public.create_team(text) from public, anon;
grant execute on function public.create_team(text) to authenticated;