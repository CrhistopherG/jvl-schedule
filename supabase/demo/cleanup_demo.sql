delete from public.rounds
where name in ('Demo pending', 'Demo proposed', 'Demo scheduled', 'Demo expired');
delete from public.teams where name in ('Test Eagles', 'Test Sharks');
delete from auth.users where email like 'demo-player-%@jvl-demo.invalid';