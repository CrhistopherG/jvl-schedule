alter table public.profiles
  add column display_name text
  check (
    display_name = btrim(display_name)
    and char_length(display_name) between 1 and 24
  );

revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));