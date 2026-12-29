alter table public.matches
  add column is_featured boolean not null default false;

alter table public.match_staff
  add column stream_url text,
  add constraint valid_stream_url check (
    stream_url is null
    or (
      role = 'media'
      and char_length(stream_url) <= 300
      and stream_url !~* '(\.\.|%2e)'
      and (
        stream_url ~ '^https://((www|ptb|canary)\.)?discord\.com/(channels|invite|events)/[^[:space:]]+$'
        or stream_url ~ '^https://discord\.gg/[^[:space:]]+$'
        or stream_url ~ '^https://((www|m|clips)\.)?twitch\.tv/[^[:space:]]+$'
        or stream_url ~ '^https://((www|m)\.)?youtube\.com/[^[:space:]]+$'
        or stream_url ~ '^https://youtu\.be/[^[:space:]]+$'
      )
    )
  );

create function public.check_can_record(target_match uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  match public.matches%rowtype;
begin
  if public.is_admin() then
    return;
  end if;

  select * into match from public.matches
  where id = target_match
  for update;

  if not exists (
    select 1
    from public.match_staff s
    join public.profiles p on p.id = s.profile_id
    where s.match_id = target_match
      and s.profile_id = auth.uid()
      and s.role = 'official'
      and p.is_official
  ) or exists (
    select 1 from public.team_members
    where profile_id = auth.uid()
      and team_id in (match.home_team_id, match.away_team_id)
  ) then
    raise exception 'not_allowed';
  end if;

  if (match.scheduled_at <= now()) is not true then
    raise exception 'match_not_started';
  end if;

  if exists (
    select 1 from public.match_results where match_id = target_match
  ) then
    raise exception 'result_exists';
  end if;
end;
$$;

revoke execute on function public.check_can_record(uuid)
  from public, anon, authenticated;

create or replace function public.save_result(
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
  perform public.check_can_record(target_match);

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

create or replace function public.save_forfeit(target_match uuid, absent text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_can_record(target_match);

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

create function public.set_stream_url(
  target_match uuid,
  target_profile uuid,
  new_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (target_profile = auth.uid()) is not true
    and not (public.is_admin() and new_url is null)
  then
    raise exception 'not_allowed';
  end if;

  update public.match_staff
  set stream_url = new_url
  where match_id = target_match
    and profile_id = target_profile
    and role = 'media';

  if not found then
    raise exception 'not_allowed';
  end if;
exception
  when check_violation then
    raise exception 'invalid_stream';
end;
$$;

create function public.set_featured(target_match uuid, featured boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_admin or is_official)
  ) then
    raise exception 'not_allowed';
  end if;

  update public.matches set is_featured = featured where id = target_match;
end;
$$;

revoke execute on function
  public.set_stream_url(uuid, uuid, text),
  public.set_featured(uuid, boolean)
  from public, anon;
grant execute on function
  public.set_stream_url(uuid, uuid, text),
  public.set_featured(uuid, boolean)
  to authenticated;