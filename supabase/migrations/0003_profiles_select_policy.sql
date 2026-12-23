grant select on public.profiles to authenticated;

create policy "Authenticated users can read profiles"
  on public.profiles for select
  to authenticated
  using (true);