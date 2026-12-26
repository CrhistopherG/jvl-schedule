create function public.is_match_participant(target_match uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.matches m
    join public.team_members tm
      on tm.team_id in (m.home_team_id, m.away_team_id)
    where m.id = target_match and tm.profile_id = auth.uid()
  );
$$;

create function public.can_edit_availability(
  target_match uuid,
  target_slot timestamptz default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_match_participant(target_match) and exists (
    select 1
    from public.matches m
    join public.rounds r on r.id = m.round_id
    where m.id = target_match
      and m.scheduled_at is null
      and now() <= r.deadline
      and (
        target_slot is null
        or (target_slot >= r.starts_at and target_slot < r.ends_at)
      )
  );
$$;

revoke all on public.availability from anon, authenticated;
grant select, insert, delete on public.availability to authenticated;

create policy "Match players and admins can read availability"
  on public.availability for select to authenticated
  using (
    (select public.is_admin()) or public.is_match_participant(match_id)
  );

create policy "Players can add their own availability"
  on public.availability for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and public.can_edit_availability(match_id, slot_start)
  );

create policy "Players can remove their own availability"
  on public.availability for delete to authenticated
  using (
    profile_id = (select auth.uid())
    and public.can_edit_availability(match_id)
  );

create function public.set_availability(target_match uuid, slots timestamptz[])
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not public.can_edit_availability(target_match) then
    raise exception 'availability_locked';
  end if;

  delete from public.availability
  where match_id = target_match and profile_id = auth.uid();

  insert into public.availability (match_id, profile_id, slot_start)
  select distinct target_match, auth.uid(), slot
  from unnest(slots) as slot;
end;
$$;

create function public.match_availability(target_match uuid)
returns table (profile_id uuid, slots timestamptz[])
language sql
stable
set search_path = ''
as $$
  select a.profile_id, array_agg(a.slot_start order by a.slot_start)
  from public.availability a
  where a.match_id = target_match
  group by a.profile_id;
$$;

create function public.my_marked_matches()
returns setof uuid
language sql
stable
set search_path = ''
as $$
  select distinct a.match_id
  from public.availability a
  where a.profile_id = auth.uid();
$$;

create function public.handle_member_left()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.availability a
  using public.matches m
  where a.match_id = m.id
    and a.profile_id = old.profile_id
    and m.scheduled_at is null
    and old.team_id in (m.home_team_id, m.away_team_id);
  return old;
end;
$$;

create trigger on_member_left
  after delete on public.team_members
  for each row execute function public.handle_member_left();

revoke execute on function
  public.is_match_participant(uuid),
  public.can_edit_availability(uuid, timestamptz),
  public.set_availability(uuid, timestamptz[]),
  public.match_availability(uuid),
  public.my_marked_matches(),
  public.handle_member_left()
from public, anon, authenticated;

grant execute on function
  public.is_match_participant(uuid),
  public.can_edit_availability(uuid, timestamptz),
  public.set_availability(uuid, timestamptz[]),
  public.match_availability(uuid),
  public.my_marked_matches()
to authenticated;