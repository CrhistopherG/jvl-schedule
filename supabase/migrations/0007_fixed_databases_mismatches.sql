begin;

alter table public.rounds add column deadline timestamptz not null;

alter table public.matches
  drop column status,
  drop column proposed_at,
  drop column proposed_by_team_id,
  add column pick_home timestamptz,
  add column pick_away timestamptz;

alter table public.matches
  drop constraint matches_home_team_id_fkey,
  drop constraint matches_away_team_id_fkey,
  add constraint matches_home_team_id_fkey
    foreign key (home_team_id) references public.teams (id) on delete cascade,
  add constraint matches_away_team_id_fkey
    foreign key (away_team_id) references public.teams (id) on delete cascade;

create unique index team_members_one_captain
  on public.team_members (team_id) where role = 'captain';

alter table public.teams rename column logo_url to logo_path;

delete from public.team_invites;
alter table public.team_invites
  drop column expires_at,
  add constraint team_invites_one_per_team unique (team_id);

create function public.handle_new_team()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.team_invites (team_id) values (new.id);
  return new;
end;
$$;

create trigger on_team_created
  after insert on public.teams
  for each row execute function public.handle_new_team();

insert into public.team_invites (team_id) select id from public.teams;

commit;