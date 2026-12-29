create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 40),
  is_current boolean not null default false,
  qualified_until smallint not null default 12,
  play_in_until smallint not null default 20,
  created_at timestamptz not null default now(),
  constraint valid_cutoffs check (
    qualified_until >= 0
    and play_in_until >= qualified_until
    and play_in_until <= 100
  )
);

create unique index one_current_season
  on public.seasons (is_current) where is_current;

insert into public.seasons (name, is_current, qualified_until, play_in_until)
select 'Season 1', true, qualified_until, play_in_until
from public.standings_settings;

drop table public.standings_settings;

alter table public.seasons enable row level security;

revoke all on public.seasons from anon, authenticated;
grant select, delete on public.seasons to authenticated;
grant insert (name) on public.seasons to authenticated;
grant update (name, qualified_until, play_in_until)
  on public.seasons to authenticated;

create policy "Authenticated users can read seasons"
  on public.seasons for select to authenticated using (true);

create policy "Admins can create seasons"
  on public.seasons for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update seasons"
  on public.seasons for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete past or future seasons"
  on public.seasons for delete to authenticated
  using ((select public.is_admin()) and not is_current);

create function public.current_season()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.seasons where is_current;
$$;

alter table public.rounds
  add column season_id uuid references public.seasons (id)
  default public.current_season();

update public.rounds set season_id = public.current_season();

alter table public.rounds alter column season_id set not null;

create function public.set_current_season(target_season uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  if not exists (select 1 from public.seasons where id = target_season) then
    raise exception 'season_not_found';
  end if;

  update public.seasons set is_current = false where is_current;
  update public.seasons set is_current = true where id = target_season;
end;
$$;

create table public.season_withdrawals (
  season_id uuid not null references public.seasons (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (season_id, team_id)
);

alter table public.season_withdrawals enable row level security;

revoke all on public.season_withdrawals from anon, authenticated;
grant select, delete on public.season_withdrawals to authenticated;
grant insert (season_id, team_id) on public.season_withdrawals
  to authenticated;

create policy "Authenticated users can read withdrawals"
  on public.season_withdrawals for select to authenticated using (true);

create policy "Admins can withdraw teams"
  on public.season_withdrawals for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins can undo withdrawals"
  on public.season_withdrawals for delete to authenticated
  using ((select public.is_admin()));

create function public.keep_teams_with_results()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.matches m
    join public.match_results r on r.match_id = m.id
    where old.id in (m.home_team_id, m.away_team_id)
  ) then
    raise exception 'team_has_results';
  end if;
  return old;
end;
$$;

create trigger before_team_deleted
  before delete on public.teams
  for each row execute function public.keep_teams_with_results();

revoke execute on function
  public.current_season(),
  public.set_current_season(uuid),
  public.keep_teams_with_results()
  from public, anon, authenticated;
grant execute on function
  public.current_season(),
  public.set_current_season(uuid)
  to authenticated;