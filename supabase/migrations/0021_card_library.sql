create table public.rarities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 24),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  effect text not null default 'tilt'
    check (effect in ('tilt', 'shine', 'holo')),
  rank smallint not null,
  constraint one_rarity_name unique (name) deferrable initially deferred
);

create table public.pack_chances (
  pack_id uuid not null references public.card_packs (id) on delete cascade,
  rarity_id uuid not null references public.rarities (id),
  chance numeric(5, 2) not null check (chance > 0 and chance <= 100),
  primary key (pack_id, rarity_id)
);

create table public.pack_cards (
  pack_id uuid not null references public.card_packs (id) on delete cascade,
  card_id uuid not null references public.cards (id) on delete cascade,
  primary key (pack_id, card_id)
);

create index pack_chances_rarity on public.pack_chances (rarity_id);
create index pack_cards_card on public.pack_cards (card_id);

insert into public.rarities (name, color, effect, rank)
select
  name,
  color,
  case
    when lower(name) in ('rare', 'epic') then 'shine'
    when lower(name) = 'legendary' then 'holo'
    else 'tilt'
  end,
  row_number() over (order by chance desc, name)
from (
  select distinct on (lower(name)) name, color, chance
  from public.pack_rarities
  order by lower(name), chance desc
) old_rarities;

insert into public.rarities (name, color, effect, rank)
select name, color, effect, rank
from (
  values
    ('Common', '#a1a1aa', 'tilt', 1),
    ('Uncommon', '#4ade80', 'tilt', 2),
    ('Rare', '#38bdf8', 'shine', 3),
    ('Epic', '#c084fc', 'shine', 4),
    ('Legendary', '#fbbf24', 'holo', 5)
) defaults (name, color, effect, rank)
where not exists (select 1 from public.rarities);

insert into public.pack_chances (pack_id, rarity_id, chance)
select old.pack_id, new.id, sum(old.chance)
from public.pack_rarities old
join public.rarities new on lower(new.name) = lower(old.name)
group by old.pack_id, new.id;

insert into public.pack_cards (pack_id, card_id)
select old.pack_id, c.id
from public.cards c
join public.pack_rarities old on old.id = c.rarity_id;

alter table public.cards drop constraint cards_rarity_id_fkey;

update public.cards c
set rarity_id = new.id
from public.pack_rarities old
join public.rarities new on lower(new.name) = lower(old.name)
where old.id = c.rarity_id;

alter table public.cards
  add constraint cards_rarity_id_fkey
    foreign key (rarity_id) references public.rarities (id),
  add column nickname text check (char_length(nickname) between 1 and 40),
  add column mask_id uuid unique,
  drop constraint cards_position_check,
  add constraint cards_position_check check (
    position in (
      'Setter',
      'Outside Hitter',
      'Opposite Hitter',
      'Middle Blocker',
      'Backrow',
      'Libero',
      'Defensive Specialist'
    )
  );

drop function public.save_pack_rarities(uuid, jsonb);
drop function public.publish_pack_drafts(uuid);
drop table public.pack_rarities;

alter table public.rarities enable row level security;
alter table public.pack_chances enable row level security;
alter table public.pack_cards enable row level security;

revoke all on public.rarities, public.pack_chances, public.pack_cards
  from anon, authenticated;
grant select on public.rarities, public.pack_chances, public.pack_cards
  to authenticated;
grant insert (nickname, mask_id), update (nickname, mask_id)
  on public.cards to authenticated;

create policy "Card makers can read rarities"
  on public.rarities for select to authenticated
  using ((select public.can_make_cards()));

create policy "Card makers can read chances"
  on public.pack_chances for select to authenticated
  using ((select public.can_make_cards()));

create policy "Card makers can read pack cards"
  on public.pack_cards for select to authenticated
  using ((select public.can_make_cards()));

create function public.save_rarities(new_rarities jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item jsonb;
  item_rank smallint := 0;
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  if (jsonb_array_length(new_rarities) between 1 and 10) is not true then
    raise exception 'invalid_rarities';
  end if;

  lock table public.rarities in share row exclusive mode;

  delete from public.rarities r
  where not exists (
    select 1 from jsonb_array_elements(new_rarities) kept
    where kept ->> 'id' = r.id::text
  );

  for item in select value from jsonb_array_elements(new_rarities) loop
    item_rank := item_rank + 1;

    if item ->> 'id' is null then
      insert into public.rarities (name, color, effect, rank)
      values (
        btrim(item ->> 'name'),
        lower(item ->> 'color'),
        item ->> 'effect',
        item_rank
      );
    else
      update public.rarities
      set name = btrim(item ->> 'name'),
          color = lower(item ->> 'color'),
          effect = item ->> 'effect',
          rank = item_rank
      where id = (item ->> 'id')::uuid;

      if not found then
        raise exception 'invalid_rarities';
      end if;
    end if;
  end loop;
end;
$$;

create function public.save_pack_chances(target_pack uuid, chances jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  perform 1 from public.card_packs where id = target_pack for update;
  if not found then
    raise exception 'pack_not_found';
  end if;

  delete from public.pack_chances where pack_id = target_pack;

  insert into public.pack_chances (pack_id, rarity_id, chance)
  select
    target_pack,
    (value ->> 'rarity_id')::uuid,
    (value ->> 'chance')::numeric(5, 2)
  from jsonb_array_elements(chances);

  if (
    select sum(chance) = 100
    from public.pack_chances
    where pack_id = target_pack
  ) is not true then
    raise exception 'invalid_total';
  end if;
end;
$$;

create function public.save_pack_cards(target_pack uuid, card_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  perform 1 from public.card_packs where id = target_pack for update;
  if not found then
    raise exception 'pack_not_found';
  end if;

  delete from public.pack_cards
  where pack_id = target_pack and card_id <> all (card_ids);

  insert into public.pack_cards (pack_id, card_id)
  select target_pack, id from public.cards where id = any (card_ids)
  on conflict do nothing;
end;
$$;

create function public.publish_cards(card_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed';
  end if;

  update public.cards
  set is_published = true
  where id = any (card_ids) and not is_published;
end;
$$;

revoke execute on function
  public.save_rarities(jsonb),
  public.save_pack_chances(uuid, jsonb),
  public.save_pack_cards(uuid, uuid[]),
  public.publish_cards(uuid[])
  from public, anon;
grant execute on function
  public.save_rarities(jsonb),
  public.save_pack_chances(uuid, jsonb),
  public.save_pack_cards(uuid, uuid[]),
  public.publish_cards(uuid[])
  to authenticated;

drop policy "Card makers can upload card images" on storage.objects;
create policy "Card makers can upload card images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cards'
    and (select public.can_make_cards())
    and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/(full|thumb|mask)$'
  );

drop policy "Card makers can delete unused card images" on storage.objects;
create policy "Card makers can delete unused card images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cards'
    and (select public.can_make_cards())
    and not exists (
      select 1 from public.cards
      where (storage.foldername(objects.name))[1]
        in (image_id::text, mask_id::text)
    )
    and not exists (
      select 1 from public.card_packs
      where image_id::text = (storage.foldername(objects.name))[1]
    )
  );