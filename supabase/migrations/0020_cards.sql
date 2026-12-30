alter table public.profiles
  add column is_card_maker boolean not null default false;

create function public.can_make_cards()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_admin or is_card_maker)
  );
$$;

create table public.card_packs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 40),
  description text not null default '' check (char_length(description) <= 200),
  cards_per_pack smallint not null default 3
    check (cards_per_pack between 1 and 10),
  image_id uuid unique,
  created_at timestamptz not null default now()
);

create table public.pack_rarities (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.card_packs (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 24),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  chance numeric(5, 2) not null check (chance > 0 and chance <= 100),
  constraint one_name_per_pack unique (pack_id, name)
    deferrable initially deferred
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  rarity_id uuid not null references public.pack_rarities (id),
  season_id uuid not null references public.seasons (id),
  team_id uuid references public.teams (id) on delete set null,
  player_name text not null check (char_length(player_name) between 1 and 40),
  position text check (
    position in (
      'Setter',
      'Outside Hitter',
      'Opposite Hitter',
      'Middle Blocker',
      'Libero',
      'Defensive Specialist'
    )
  ),
  rating smallint check (rating between 1 and 99),
  image_id uuid not null unique,
  is_published boolean not null default false,
  created_by uuid default auth.uid()
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index cards_rarity on public.cards (rarity_id);
create index cards_season on public.cards (season_id);
create index cards_team on public.cards (team_id);

alter table public.card_packs enable row level security;
alter table public.pack_rarities enable row level security;
alter table public.cards enable row level security;

revoke all on public.card_packs, public.pack_rarities, public.cards
  from anon, authenticated;
grant select, delete on public.card_packs, public.cards to authenticated;
grant select on public.pack_rarities to authenticated;
grant insert (name, description, cards_per_pack, image_id),
  update (name, description, cards_per_pack, image_id)
  on public.card_packs to authenticated;
grant insert (
    rarity_id, season_id, team_id, player_name, position, rating, image_id
  ),
  update (
    rarity_id, season_id, team_id, player_name, position, rating, image_id
  )
  on public.cards to authenticated;

create policy "Card makers can read packs"
  on public.card_packs for select to authenticated
  using ((select public.can_make_cards()));

create policy "Admins can create packs"
  on public.card_packs for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update packs"
  on public.card_packs for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete packs"
  on public.card_packs for delete to authenticated
  using ((select public.is_admin()));

create policy "Card makers can read rarities"
  on public.pack_rarities for select to authenticated
  using ((select public.can_make_cards()));

create policy "Card makers can read cards"
  on public.cards for select to authenticated
  using ((select public.can_make_cards()));

create policy "Card makers can create drafts"
  on public.cards for insert to authenticated
  with check ((select public.can_make_cards()) and not is_published);

create policy "Card makers can update drafts"
  on public.cards for update to authenticated
  using (
    (select public.is_admin())
    or ((select public.can_make_cards()) and not is_published)
  )
  with check (
    (select public.is_admin())
    or ((select public.can_make_cards()) and not is_published)
  );

create policy "Card makers can delete drafts"
  on public.cards for delete to authenticated
  using (
    (select public.is_admin())
    or ((select public.can_make_cards()) and not is_published)
  );

create function public.set_card_maker(target_profile uuid, card_maker boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  update public.profiles
  set is_card_maker = card_maker
  where id = target_profile;

  if not found then
    raise exception 'profile_not_found';
  end if;
end;
$$;

create function public.save_pack_rarities(target_pack uuid, rarities jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item jsonb;
  total numeric := 0;
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  perform 1 from public.card_packs where id = target_pack for update;
  if not found then
    raise exception 'pack_not_found';
  end if;

  if (jsonb_array_length(rarities) between 1 and 10) is not true then
    raise exception 'invalid_rarities';
  end if;

  if exists (
    select 1
    from public.pack_rarities r
    join public.cards c on c.rarity_id = r.id
    where r.pack_id = target_pack
      and not exists (
        select 1 from jsonb_array_elements(rarities) kept
        where kept ->> 'id' = r.id::text
      )
  ) then
    raise exception 'rarity_in_use';
  end if;

  delete from public.pack_rarities r
  where r.pack_id = target_pack
    and not exists (
      select 1 from jsonb_array_elements(rarities) kept
      where kept ->> 'id' = r.id::text
    );

  for item in select value from jsonb_array_elements(rarities) loop
    total := total + (item ->> 'chance')::numeric(5, 2);

    if item ->> 'id' is null then
      insert into public.pack_rarities (pack_id, name, color, chance)
      values (
        target_pack,
        btrim(item ->> 'name'),
        lower(item ->> 'color'),
        (item ->> 'chance')::numeric(5, 2)
      );
    else
      update public.pack_rarities
      set name = btrim(item ->> 'name'),
          color = lower(item ->> 'color'),
          chance = (item ->> 'chance')::numeric(5, 2)
      where id = (item ->> 'id')::uuid and pack_id = target_pack;

      if not found then
        raise exception 'invalid_rarities';
      end if;
    end if;
  end loop;

  if (total = 100) is not true then
    raise exception 'invalid_total';
  end if;
end;
$$;

create function public.set_card_published(target_card uuid, published boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  update public.cards set is_published = published where id = target_card;

  if not found then
    raise exception 'card_not_found';
  end if;
end;
$$;

create function public.publish_pack_drafts(target_pack uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  update public.cards c
  set is_published = true
  from public.pack_rarities r
  where r.id = c.rarity_id
    and r.pack_id = target_pack
    and not c.is_published;
end;
$$;

revoke execute on function
  public.can_make_cards(),
  public.set_card_maker(uuid, boolean),
  public.save_pack_rarities(uuid, jsonb),
  public.set_card_published(uuid, boolean),
  public.publish_pack_drafts(uuid)
  from public, anon;
grant execute on function
  public.can_make_cards(),
  public.set_card_maker(uuid, boolean),
  public.save_pack_rarities(uuid, jsonb),
  public.set_card_published(uuid, boolean),
  public.publish_pack_drafts(uuid)
  to authenticated;

insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('cards', 'cards', true, 3145728, array['image/webp', 'image/png']);

create policy "Card makers can read card images"
  on storage.objects for select to authenticated
  using (bucket_id = 'cards' and (select public.can_make_cards()));

create policy "Card makers can upload card images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cards'
    and (select public.can_make_cards())
    and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/(full|thumb)$'
  );

create policy "Card makers can delete unused card images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cards'
    and (select public.can_make_cards())
    and not exists (
      select 1 from public.cards
      where image_id::text = (storage.foldername(objects.name))[1]
    )
    and not exists (
      select 1 from public.card_packs
      where image_id::text = (storage.foldername(objects.name))[1]
    )
  );