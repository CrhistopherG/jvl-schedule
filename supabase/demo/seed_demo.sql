do $$
declare
  me uuid;
  eagles uuid;
  sharks uuid;
  player uuid;
  new_round uuid;
  names text[] := array[
    'Ace', 'Blaze', 'Comet', 'Dash', 'Echo', 'Flash', 'Ghost',
    'Hammer', 'Ivy', 'Jet', 'Knox', 'Luna', 'Maverick', 'Nova'
  ];
begin
  if exists (select 1 from public.teams where name in ('Test Eagles', 'Test Sharks')) then
    raise exception 'Demo data already exists. Run cleanup_demo.sql first.';
  end if;

  insert into public.teams (name) values ('Test Eagles') returning id into eagles;
  insert into public.teams (name) values ('Test Sharks') returning id into sharks;

  for i in 1 .. 14 loop
    player := gen_random_uuid();
    insert into auth.users (
      id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      player, '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated',
      format('demo-player-%s@jvl-demo.invalid', i),
      '{"provider": "demo"}', jsonb_build_object('full_name', names[i]),
      now(), now(), '', '', '', ''
    );

    insert into public.team_members (team_id, profile_id, role)
    values (
      case when i <= 7 then eagles else sharks end,
      player,
      case when i = 8 then 'captain' else 'player' end
    );
  end loop;

  -- Tu cuenta (la admin) será capitana de Test Eagles si no tiene equipo
  select id into me from public.profiles where is_admin order by created_at limit 1;
  if me is not null then
    insert into public.team_members (team_id, profile_id, role)
    values (eagles, me, 'captain')
    on conflict (profile_id) do nothing;
  end if;

  insert into public.rounds (name, starts_at, ends_at, deadline)
  values ('Demo pending', now() + interval '1 day', now() + interval '8 days', now() + interval '6 days')
  returning id into new_round;
  insert into public.matches (round_id, home_team_id, away_team_id)
  values (new_round, eagles, sharks);

  insert into public.rounds (name, starts_at, ends_at, deadline)
  values ('Demo proposed', now() + interval '1 day', now() + interval '8 days', now() + interval '6 days')
  returning id into new_round;
  insert into public.matches (round_id, home_team_id, away_team_id, pick_away)
  values (new_round, eagles, sharks, date_trunc('hour', now()) + interval '2 days');

  insert into public.rounds (name, starts_at, ends_at, deadline)
  values ('Demo scheduled', now() + interval '1 day', now() + interval '8 days', now() + interval '6 days')
  returning id into new_round;
  insert into public.matches (round_id, home_team_id, away_team_id, scheduled_at)
  values (new_round, eagles, sharks, date_trunc('hour', now()) + interval '3 days');

  insert into public.rounds (name, starts_at, ends_at, deadline)
  values ('Demo expired', now() - interval '8 days', now() - interval '1 day', now() - interval '2 days')
  returning id into new_round;
  insert into public.matches (round_id, home_team_id, away_team_id)
  values (new_round, eagles, sharks);
end;
$$;