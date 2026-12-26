do $$
declare
  captain uuid := (
    select id from auth.users where email = 'demo-player-8@jvl-demo.invalid'
  );
  target public.matches%rowtype;
begin
  select m.* into target
  from public.matches m
  join public.rounds r on r.id = m.round_id
  where r.name = 'Demo pending';

  if target.pick_home is null then
    raise exception 'Propose a time as captain of Test Eagles first.';
  end if;

  perform set_config('request.jwt.claim.sub', captain::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', captain, 'role', 'authenticated')::text,
    true
  );
  perform public.pick_slot(target.id, target.pick_home);
end;
$$;