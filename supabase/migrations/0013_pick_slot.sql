create function public.pick_slot(target_match uuid, target_slot timestamptz)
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
    and role = 'captain'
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

revoke execute on function public.pick_slot(uuid, timestamptz)
  from public, anon;
grant execute on function public.pick_slot(uuid, timestamptz)
  to authenticated;