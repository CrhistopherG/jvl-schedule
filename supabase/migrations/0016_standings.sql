create table public.standings_settings (
  id boolean primary key default true check (id),
  qualified_until smallint not null default 12,
  play_in_until smallint not null default 20,
  constraint valid_cutoffs check (
    qualified_until >= 0
    and play_in_until >= qualified_until
    and play_in_until <= 100
  )
);

insert into public.standings_settings default values;

alter table public.standings_settings enable row level security;

revoke all on public.standings_settings from anon, authenticated;
grant select on public.standings_settings to authenticated;
grant update (qualified_until, play_in_until)
  on public.standings_settings to authenticated;

create policy "Authenticated users can read standings settings"
  on public.standings_settings for select to authenticated using (true);

create policy "Admins can update standings settings"
  on public.standings_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));