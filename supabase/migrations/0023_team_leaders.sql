create or replace function public.can_manage_team(target_team uuid)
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
      and role in ('captain', 'vice_captain', 'court_captain')
  );
$$;

create or replace function public.team_invite_code(target_team uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select i.code
  from public.team_invites i
  where i.team_id = target_team and public.can_manage_team(target_team);
$$;

alter policy "Leave a team or remove its members"
  on public.team_members
  using (
    profile_id = (select auth.uid())
    or (select public.is_admin())
    or (role <> 'captain' and public.can_manage_team(team_id))
  );

create or replace function public.set_team_role(
  target_team uuid,
  target_player uuid,
  new_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() and not exists (
    select 1 from public.team_members
    where team_id = target_team
      and profile_id = auth.uid()
      and role = 'captain'
  ) then
    raise exception 'not_authorized';
  end if;

  if (new_role in ('vice_captain', 'court_captain', 'player')) is not true then
    raise exception 'invalid_role';
  end if;

  if not exists (
    select 1 from public.team_members
    where team_id = target_team
      and profile_id = target_player
      and role <> 'captain'
  ) then
    raise exception 'invalid_player';
  end if;

  if new_role <> 'player' then
    update public.team_members set role = 'player'
    where team_id = target_team
      and role = new_role
      and profile_id <> target_player;
  end if;

  update public.team_members set role = new_role
  where team_id = target_team and profile_id = target_player;
end;
$$;