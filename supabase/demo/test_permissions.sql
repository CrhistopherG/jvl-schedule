drop table if exists permission_results;
create temp table permission_results (
  id int, tested_as text, action text, expected text, result text
);

do $$
declare
  eagles uuid := (select id from public.teams where name = 'Test Eagles');
  sharks uuid := (select id from public.teams where name = 'Test Sharks');
  player uuid := (select id from auth.users where email = 'demo-player-9@jvl-demo.invalid');
  captain uuid := (select id from auth.users where email = 'demo-player-8@jvl-demo.invalid');
  rival uuid := (select id from auth.users where email = 'demo-player-1@jvl-demo.invalid');
  admin uuid := (select id from public.profiles where is_admin order by created_at limit 1);
  target_match uuid := (
    select m.id from public.matches m
    join public.rounds r on r.id = m.round_id
    where r.name = 'Demo pending'
  );
  scheduled_match uuid := (
    select m.id from public.matches m
    join public.rounds r on r.id = m.round_id
    where r.name = 'Demo scheduled'
  );
  good_slot timestamptz := date_trunc('hour', now()) + interval '3 days';
  new_round text := $q$insert into public.rounds (name, starts_at, ends_at, deadline)
    values ('X', now(), now() + interval '1 day', now())$q$;
  set_time text := format('update public.matches set scheduled_at = now() where id = %L', target_match);
  test record;
  affected int;
  outcome text;
  position int := 0;
begin
  if player is null or admin is null then
    raise exception 'Run seed_demo.sql first and check that your account is admin.';
  end if;

  for test in
    select * from (values
      ('visitor', null::uuid, 'read rounds', 'blocked', 'select id from public.rounds'),
      ('player', player, 'read rounds', 'allowed', 'select id from public.rounds'),
      ('player', player, 'change own name', 'allowed', format('update public.profiles set display_name = ''X'' where id = %L', player)),
      ('player', player, 'leave team', 'allowed', format('delete from public.team_members where profile_id = %L', player)),
      ('player', player, 'become admin', 'blocked', format('update public.profiles set is_admin = true where id = %L', player)),
      ('player', player, 'become captain', 'blocked', format('select public.set_captain(%L, %L)', sharks, player)),
      ('player', player, 'change another name', 'blocked', format('update public.profiles set display_name = ''X'' where id = %L', rival)),
      ('player', player, 'remove captain', 'blocked', format('delete from public.team_members where profile_id = %L', captain)),
      ('player', player, 'change team logo', 'blocked', format('select public.set_team_logo(%L, null)', sharks)),
      ('player', player, 'create team', 'blocked', 'insert into public.teams (name) values (''X'')'),
      ('player', player, 'create round', 'blocked', new_round),
      ('player', player, 'set match time', 'blocked', set_time),
      ('visitor', null, 'read availability', 'blocked', 'select match_id from public.availability'),
      ('player', player, 'read availability', 'allowed', format('select * from public.match_availability(%L)', target_match)),
      ('player', player, 'save availability', 'allowed', format('select public.set_availability(%L, array[%L::timestamptz])', target_match, good_slot)),
      ('player', player, 'mark outside the round', 'blocked', format('select public.set_availability(%L, array[%L::timestamptz])', target_match, good_slot + interval '30 days')),
      ('player', player, 'mark a scheduled match', 'blocked', format('select public.set_availability(%L, array[%L::timestamptz])', scheduled_match, good_slot)),
      ('player', player, 'mark for another player', 'blocked', format('insert into public.availability values (%L, %L, %L)', target_match, captain, good_slot + interval '12 hours')),
      ('player', player, 'propose a time', 'blocked', format('select public.pick_slot(%L, %L)', target_match, good_slot)),
      ('captain', captain, 'propose a time', 'allowed', format('select public.pick_slot(%L, %L)', target_match, good_slot)),
      ('captain', captain, 'propose a past time', 'blocked', format('select public.pick_slot(%L, %L)', target_match, now() - interval '1 hour')),
      ('captain', captain, 'change a scheduled match', 'blocked', format('select public.pick_slot(%L, %L)', scheduled_match, good_slot)),
      ('captain', captain, 'remove own player', 'allowed', format('delete from public.team_members where profile_id = %L', player)),
      ('captain', captain, 'change own logo', 'allowed', format('select public.set_team_logo(%L, null)', sharks)),
      ('captain', captain, 'remove rival player', 'blocked', format('delete from public.team_members where profile_id = %L', rival)),
      ('captain', captain, 'change rival logo', 'blocked', format('select public.set_team_logo(%L, null)', eagles)),
      ('captain', captain, 'delete match', 'blocked', format('delete from public.matches where id = %L', target_match)),
      ('captain', captain, 'set match time', 'blocked', set_time),
      ('admin', admin, 'create round', 'allowed', new_round),
      ('admin', admin, 'set match time', 'allowed', set_time),
      ('admin', admin, 'delete match', 'allowed', format('delete from public.matches where id = %L', target_match)),
      ('admin', admin, 'change captain pick', 'blocked', format('update public.matches set pick_home = now() where id = %L', target_match))
    ) as t (tested_as, user_id, action, expected, query)
  loop
    position := position + 1;
    begin
      perform set_config('request.jwt.claim.sub', coalesce(test.user_id::text, ''), true);
      perform set_config(
        'request.jwt.claims',
        case when test.user_id is null then '{"role": "anon"}'
          else json_build_object('sub', test.user_id, 'role', 'authenticated')::text end,
        true
      );
      execute format('set local role %I',
        case when test.user_id is null then 'anon' else 'authenticated' end);
      execute test.query;
      get diagnostics affected = row_count;
      raise exception using errcode = 'P9999',
        message = case when affected > 0 then 'allowed' else 'blocked' end;
    exception
      when sqlstate 'P9999' then outcome := sqlerrm;
      when insufficient_privilege or raise_exception then outcome := 'blocked';
    end;

    insert into permission_results
    values (position, test.tested_as, test.action, test.expected, outcome);
  end loop;
end;
$$;

select
  case when expected = result then 'OK' else 'FAIL' end as status,
  tested_as, action, expected, result
from permission_results
order by status, id;