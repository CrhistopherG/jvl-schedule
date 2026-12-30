create table public.guest_players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 32),
  token text not null unique
    default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

create unique index guest_players_team_name
  on public.guest_players (team_id, lower(name));

create table public.guest_availability (
  match_id uuid not null references public.matches (id) on delete cascade,
  guest_id uuid not null references public.guest_players (id)
    on delete cascade,
  slot_start timestamptz not null,
  primary key (match_id, guest_id, slot_start),
  check (mod(extract(epoch from slot_start), 1800) = 0)
);

create index guest_availability_guest
  on public.guest_availability (guest_id);

alter table public.guest_players enable row level security;
alter table public.guest_availability enable row level security;

revoke all on public.guest_players, public.guest_availability
  from anon, authenticated;
grant select (id, team_id, name, created_at), delete
  on public.guest_players to authenticated;
grant select on public.guest_availability to authenticated;

create policy "Authenticated users can read guest players"
  on public.guest_players for select to authenticated using (true);

create policy "Team managers can remove guest players"
  on public.guest_players for delete to authenticated
  using (public.can_manage_team(team_id));

create policy "Match players and admins can read guest availability"
  on public.guest_availability for select to authenticated
  using (
    (select public.is_admin()) or public.is_match_participant(match_id)
  );

create function public.add_guest(target_team uuid, guest_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_team(target_team) then
    raise exception 'not_authorized';
  end if;

  perform 1 from public.teams where id = target_team for update;

  if (
    select count(*) from public.guest_players where team_id = target_team
  ) >= 20 then
    raise exception 'too_many_guests';
  end if;

  insert into public.guest_players (team_id, name)
  values (target_team, btrim(guest_name));
end;
$$;

create function public.guest_links(target_team uuid)
returns table (id uuid, name text, token text)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.name, g.token
  from public.guest_players g
  where g.team_id = target_team and public.can_manage_team(target_team)
  order by lower(g.name);
$$;

create function public.replace_guest_link(target_guest uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.guest_players
  set token = replace(gen_random_uuid()::text, '-', '')
  where id = target_guest and public.can_manage_team(team_id);

  if not found then
    raise exception 'not_authorized';
  end if;
end;
$$;

create function public.guest_match_availability(target_match uuid)
returns table (guest_id uuid, slots timestamptz[])
language sql
stable
set search_path = ''
as $$
  select a.guest_id, array_agg(a.slot_start order by a.slot_start)
  from public.guest_availability a
  where a.match_id = target_match
  group by a.guest_id;
$$;

create function public.guest_page(guest_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', g.name,
    'team', t.name,
    'matches', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'opponent', rival.name,
            'round', r.name,
            'starts_at', r.starts_at,
            'ends_at', r.ends_at,
            'deadline', r.deadline,
            'scheduled_at', m.scheduled_at,
            'slots', coalesce(
              (
                select jsonb_agg(a.slot_start order by a.slot_start)
                from public.guest_availability a
                where a.match_id = m.id and a.guest_id = g.id
              ),
              '[]'
            )
          )
          order by r.deadline, rival.name
        )
        from public.matches m
        join public.rounds r on r.id = m.round_id
        join public.teams rival
          on rival.id in (m.home_team_id, m.away_team_id)
          and rival.id <> g.team_id
        where g.team_id in (m.home_team_id, m.away_team_id)
          and (
            m.scheduled_at > now()
            or (m.scheduled_at is null and r.deadline >= now())
          )
          and not exists (
            select 1 from public.match_results s where s.match_id = m.id
          )
      ),
      '[]'
    )
  )
  from public.guest_players g
  join public.teams t on t.id = g.team_id
  where g.token = guest_token;
$$;

create function public.set_guest_availability(
  guest_token text,
  target_match uuid,
  slots timestamptz[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  guest public.guest_players%rowtype;
  round public.rounds%rowtype;
begin
  select * into guest from public.guest_players
  where token = guest_token
  for update;

  if not found then
    raise exception 'invalid_link';
  end if;

  select r.* into round
  from public.matches m
  join public.rounds r on r.id = m.round_id
  where m.id = target_match
    and guest.team_id in (m.home_team_id, m.away_team_id)
    and m.scheduled_at is null
    and r.deadline >= now()
    and not exists (
      select 1 from public.match_results s where s.match_id = m.id
    );

  if not found then
    raise exception 'availability_locked';
  end if;

  if exists (
    select 1 from unnest(slots) as slot
    where (slot >= round.starts_at and slot < round.ends_at) is not true
  ) then
    raise exception 'invalid_slot';
  end if;

  delete from public.guest_availability
  where match_id = target_match and guest_id = guest.id;

  insert into public.guest_availability (match_id, guest_id, slot_start)
  select distinct target_match, guest.id, slot
  from unnest(slots) as slot;
end;
$$;

revoke execute on function
  public.add_guest(uuid, text),
  public.guest_links(uuid),
  public.replace_guest_link(uuid),
  public.guest_match_availability(uuid),
  public.guest_page(text),
  public.set_guest_availability(text, uuid, timestamptz[])
  from public, anon;
grant execute on function
  public.add_guest(uuid, text),
  public.guest_links(uuid),
  public.replace_guest_link(uuid),
  public.guest_match_availability(uuid)
  to authenticated;
grant execute on function
  public.guest_page(text),
  public.set_guest_availability(text, uuid, timestamptz[])
  to anon, authenticated;