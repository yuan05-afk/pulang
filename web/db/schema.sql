-- Neon Postgres. Accounts and sessions live in the neon_auth schema, which Neon Auth creates.
create extension if not exists vector;

create table pets (
  id uuid primary key default gen_random_uuid(),
  owner text not null,                       -- neon_auth user id
  name text not null check (length(name) between 1 and 30),
  kind text not null check (kind in ('dog', 'cat')),
  about text not null default '' check (length(about) <= 80),
  area text not null default '' check (length(area) <= 40),
  lost boolean not null default false,       -- only missing pets can be found by other people
  model text not null,                       -- numbers from different model versions can't be compared
  created_at timestamptz not null default now()
);
create index pets_owner on pets (owner);
create index pets_lost on pets (model, kind) where lost;

create table pet_photos (
  pet uuid not null references pets on delete cascade,
  n smallint not null check (n between 0 and 2),
  photo text not null check (length(photo) <= 200000),  -- small JPEG as a data URL
  v vector(192) not null,
  primary key (pet, n)
);

-- Photos of found pets that nobody has claimed yet. The API deletes them after 30 days.
create table found (
  id uuid primary key default gen_random_uuid(),
  owner text not null,                       -- neon_auth user id of the finder
  photo text not null check (length(photo) <= 200000),
  area text not null default '' check (length(area) <= 40),
  model text not null,
  v vector(192) not null,
  at timestamptz not null default now()
);
create index found_recent on found (model, at);

-- Rate limits. "who" is a keyed hash, never an address.
create table requests (who text not null, what text not null, at timestamptz not null default now());
create index requests_recent on requests (who, what, at);
