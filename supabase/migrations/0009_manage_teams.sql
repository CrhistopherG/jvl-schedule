create function public.can_manage_team(target_team uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.team_members
    where team_id = target_team
      and profile_id = auth.uid()
      and role = 'captain'
  );
$$;

create function public.regenerate_invite_code(target_team uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_team(target_team) then
    raise exception 'not_authorized';
  end if;

  update public.team_invites
  set code = replace(gen_random_uuid()::text, '-', '')
  where team_id = target_team;
end;
$$;

revoke execute on function
  public.can_manage_team(uuid),
  public.regenerate_invite_code(uuid)
from public, anon;

grant execute on function
  public.can_manage_team(uuid),
  public.regenerate_invite_code(uuid)
to authenticated;

grant delete on public.team_members to authenticated;

create policy "Leave a team or remove its members"
  on public.team_members for delete to authenticated
  using (
    profile_id = (select auth.uid())
    or public.can_manage_team(team_id)
  );

revoke update on public.teams from anon, authenticated;
grant update (name), delete on public.teams to authenticated;

create policy "Admins can update teams"
  on public.teams for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete teams"
  on public.teams for delete to authenticated
  using ((select public.is_admin()));