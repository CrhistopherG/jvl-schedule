revoke insert, update, delete on public.rounds, public.matches
  from anon, authenticated;

grant select, insert, update, delete on public.rounds to authenticated;
grant select, delete on public.matches to authenticated;
grant insert (round_id, home_team_id, away_team_id) on public.matches
  to authenticated;
grant update (scheduled_at) on public.matches to authenticated;

create policy "Authenticated users can read rounds"
  on public.rounds for select to authenticated using (true);

create policy "Admins can manage rounds"
  on public.rounds for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Authenticated users can read matches"
  on public.matches for select to authenticated using (true);

create policy "Admins can manage matches"
  on public.matches for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create function public.handle_match_unscheduled()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.scheduled_at is not null and new.scheduled_at is null then
    new.pick_home := null;
    new.pick_away := null;
  end if;
  return new;
end;
$$;

create trigger on_match_unscheduled
  before update on public.matches
  for each row execute function public.handle_match_unscheduled();