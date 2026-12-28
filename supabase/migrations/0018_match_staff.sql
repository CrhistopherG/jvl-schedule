alter table public.profiles
  add column is_official boolean not null default false,
  add column is_media boolean not null default false;

create table public.match_staff (
  match_id uuid not null references public.matches (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('official', 'media')),
  created_at timestamptz not null default now(),
  primary key (match_id, profile_id)
);

create index match_staff_profile on public.match_staff (profile_id);

alter table public.match_staff enable row level security;

revoke all on public.match_staff from anon, authenticated;
grant select on public.match_staff to authenticated;

create policy "Authenticated users can read match staff"
  on public.match_staff for select to authenticated using (true);

create function public.set_staff_roles(
  target_profile uuid,
  official boolean,
  media boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  update public.profiles
  set is_official = official, is_media = media
  where id = target_profile;

  if not found then
    raise exception 'profile_not_found';
  end if;

  delete from public.match_staff s
  using public.matches m
  where m.id = s.match_id
    and s.profile_id = target_profile
    and m.scheduled_at > now()
    and ((s.role = 'official' and not official)
      or (s.role = 'media' and not media));
end;
$$;

create function public.join_match_staff(target_match uuid, staff_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  match public.matches%rowtype;
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid()
      and ((staff_role = 'official' and is_official)
        or (staff_role = 'media' and is_media))
  ) then
    raise exception 'not_allowed';
  end if;

  select * into match from public.matches
  where id = target_match
  for update;

  if (match.scheduled_at > now()) is not true
    or exists (
      select 1 from public.match_results where match_id = target_match
    )
  then
    raise exception 'match_closed';
  end if;

  if staff_role = 'official' and exists (
    select 1 from public.team_members
    where profile_id = auth.uid()
      and team_id in (match.home_team_id, match.away_team_id)
  ) then
    raise exception 'own_team';
  end if;

  if exists (
    select 1 from public.match_staff
    where match_id = target_match and profile_id = auth.uid()
  ) then
    raise exception 'already_joined';
  end if;

  if (
    select count(*) from public.match_staff
    where match_id = target_match and role = staff_role
  ) >= 2 then
    raise exception 'staff_full';
  end if;

  insert into public.match_staff (match_id, profile_id, role)
  values (target_match, auth.uid(), staff_role);
end;
$$;

create function public.leave_match_staff(
  target_match uuid,
  target_profile uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    if target_profile is distinct from auth.uid() then
      raise exception 'not_allowed';
    end if;

    if not exists (
      select 1 from public.matches
      where id = target_match and scheduled_at > now()
    ) then
      raise exception 'match_closed';
    end if;
  end if;

  delete from public.match_staff
  where match_id = target_match and profile_id = target_profile;
end;
$$;

create function public.clear_match_staff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.match_staff where match_id = new.id;
  return null;
end;
$$;

create trigger on_match_time_removed
  after update of scheduled_at on public.matches
  for each row
  when (old.scheduled_at is not null and new.scheduled_at is null)
  execute function public.clear_match_staff();

revoke execute on function
  public.set_staff_roles(uuid, boolean, boolean),
  public.join_match_staff(uuid, text),
  public.leave_match_staff(uuid, uuid),
  public.clear_match_staff()
  from public, anon, authenticated;
grant execute on function
  public.set_staff_roles(uuid, boolean, boolean),
  public.join_match_staff(uuid, text),
  public.leave_match_staff(uuid, uuid)
  to authenticated;