create function public.team_by_invite(invite_code text)
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.name
  from public.team_invites i
  join public.teams t on t.id = i.team_id
  where i.code = invite_code;
$$;

create function public.join_team(invite_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_team uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select i.team_id into target_team
  from public.team_invites i
  where i.code = invite_code;

  if target_team is null then
    raise exception 'invalid_code';
  end if;

  if exists (
    select 1 from public.team_members where profile_id = auth.uid()
  ) then
    raise exception 'already_on_team';
  end if;

  insert into public.team_members (team_id, profile_id)
  values (target_team, auth.uid());

  return target_team;
end;
$$;

create function public.team_invite_code(target_team uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select i.code
  from public.team_invites i
  where i.team_id = target_team
    and (
      public.is_admin()
      or exists (
        select 1 from public.team_members m
        where m.team_id = target_team
          and m.profile_id = auth.uid()
          and m.role = 'captain'
      )
    );
$$;

create function public.set_captain(target_team uuid, new_captain uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_authorized';
  end if;

  update public.team_members set role = 'player'
  where team_id = target_team and role = 'captain';

  if new_captain is not null then
    update public.team_members set role = 'captain'
    where team_id = target_team and profile_id = new_captain;

    if not found then
      raise exception 'not_a_member';
    end if;
  end if;
end;
$$;

revoke execute on function
  public.team_by_invite(text),
  public.join_team(text),
  public.team_invite_code(uuid),
  public.set_captain(uuid, uuid)
from public, anon;

grant execute on function
  public.team_by_invite(text),
  public.join_team(text),
  public.team_invite_code(uuid),
  public.set_captain(uuid, uuid)
to authenticated;