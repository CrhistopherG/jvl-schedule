begin;

alter table public.team_members
  drop constraint team_members_role_check,
  add constraint team_members_role_check
    check (role in ('captain', 'vice_captain', 'court_captain', 'player'));

drop index public.team_members_one_captain;
create unique index team_members_one_per_role
  on public.team_members (team_id, role) where role <> 'player';

create function public.set_team_role(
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
  if not public.can_manage_team(target_team) then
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

revoke execute on function public.set_team_role(uuid, uuid, text)
  from public, anon;
grant execute on function public.set_team_role(uuid, uuid, text)
  to authenticated;

create or replace function public.pick_slot(
  target_match uuid,
  target_slot timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  match public.matches%rowtype;
  round public.rounds%rowtype;
  my_team uuid;
begin
  select * into match from public.matches
  where id = target_match
  for update;

  select team_id into my_team from public.team_members
  where profile_id = auth.uid()
    and role in ('captain', 'vice_captain', 'court_captain')
    and team_id in (match.home_team_id, match.away_team_id);

  if my_team is null then
    raise exception 'not_captain';
  end if;

  select * into round from public.rounds where id = match.round_id;

  if match.scheduled_at is not null or now() > round.deadline then
    raise exception 'match_closed';
  end if;

  if target_slot < greatest(now(), round.starts_at)
    or target_slot >= round.ends_at
  then
    raise exception 'invalid_slot';
  end if;

  if my_team = match.home_team_id then
    match.pick_home := target_slot;
  else
    match.pick_away := target_slot;
  end if;

  update public.matches
  set pick_home = match.pick_home,
      pick_away = match.pick_away,
      scheduled_at = case
        when match.pick_home = match.pick_away then target_slot
      end
  where id = target_match;
end;
$$;

commit;