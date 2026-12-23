-- Profiles table
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  discord_id text unique,
  username text not null,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Teams table
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.teams enable row level security;

-- Team Members table
create table public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  role text not null default 'player' check (role in ('captain', 'player')),
  joined_at timestamptz not null default now(),
  primary key (team_id, profile_id)
);

alter table public.team_members enable row level security;

-- Team Invites table
create table public.team_invites (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

alter table public.team_invites enable row level security;

-- Rounds table
create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

alter table public.rounds enable row level security;

-- Matches table
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  home_team_id uuid not null references public.teams (id),
  away_team_id uuid not null references public.teams (id),
  status text not null default 'pending'
    check (status in ('pending', 'proposed', 'scheduled', 'played', 'cancelled')),
  proposed_at timestamptz,
  proposed_by_team_id uuid references public.teams (id),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  check (home_team_id <> away_team_id),
  check (proposed_by_team_id in (home_team_id, away_team_id)),
  unique (round_id, home_team_id, away_team_id)
);

alter table public.matches enable row level security;

-- Availability table
create table public.availability (
  match_id uuid not null references public.matches (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  slot_start timestamptz not null,
  primary key (match_id, profile_id, slot_start),
  check (mod(extract(epoch from slot_start), 1800) = 0)
);

alter table public.availability enable row level security;