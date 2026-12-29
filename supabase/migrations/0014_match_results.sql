create table public.match_results (
  match_id uuid primary key references public.matches (id) on delete cascade,
  home_points smallint[] not null default '{}',
  away_points smallint[] not null default '{}',
  forfeit text check (forfeit in ('home', 'away', 'both')),
  recorded_by uuid references public.profiles (id) on delete set null,
  recorded_at timestamptz not null default now()
);

alter table public.match_results enable row level security;

revoke all on public.match_results from anon, authenticated;
grant select on public.match_results to authenticated;

create policy "Authenticated users can read match results"
  on public.match_results for select to authenticated using (true);

create function public.save_result(
  target_match uuid,
  home_scores int[],
  away_scores int[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  match_time timestamptz;
  total int := cardinality(home_scores);
  home_sets int := 0;
  home int;
  away int;
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  select scheduled_at into match_time
  from public.matches where id = target_match;

  if match_time is null or match_time > now() then
    raise exception 'match_not_started';
  end if;

  if (total in (2, 3) and total = cardinality(away_scores)) is not true then
    raise exception 'invalid_score';
  end if;

  for i in 1 .. total loop
    home := home_scores[i];
    away := away_scores[i];

    if (
      least(home, away) >= 0
      and abs(home - away) >= 2
      and greatest(home, away) >= 25
      and (greatest(home, away) = 25 or abs(home - away) = 2)
    ) is not true then
      raise exception 'invalid_score';
    end if;

    if i <= 2 and home > away then
      home_sets := home_sets + 1;
    end if;
  end loop;

  if (home_sets = 1) <> (total = 3) then
    raise exception 'invalid_score';
  end if;

  insert into public.match_results
    (match_id, home_points, away_points, forfeit, recorded_by)
  values (target_match, home_scores, away_scores, null, auth.uid())
  on conflict (match_id) do update
  set home_points = excluded.home_points,
      away_points = excluded.away_points,
      forfeit = null,
      recorded_by = excluded.recorded_by,
      recorded_at = now();
end;
$$;

create function public.save_forfeit(target_match uuid, absent text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  if (absent in ('home', 'away', 'both')) is not true then
    raise exception 'invalid_forfeit';
  end if;

  insert into public.match_results (match_id, forfeit, recorded_by)
  values (target_match, absent, auth.uid())
  on conflict (match_id) do update
  set home_points = '{}',
      away_points = '{}',
      forfeit = excluded.forfeit,
      recorded_by = excluded.recorded_by,
      recorded_at = now();
end;
$$;

create function public.delete_result(target_match uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  delete from public.match_results where match_id = target_match;
end;
$$;

revoke execute on function
  public.save_result(uuid, int[], int[]),
  public.save_forfeit(uuid, text),
  public.delete_result(uuid)
  from public, anon;
grant execute on function
  public.save_result(uuid, int[], int[]),
  public.save_forfeit(uuid, text),
  public.delete_result(uuid)
  to authenticated;