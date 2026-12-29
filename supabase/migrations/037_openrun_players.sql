/*
  Migration 037: more than one player in Open Run.

  openrun_players is one row per person Remi lets in. There's no sign-up: only
  the admin page makes a player. name is a nickname, never a full name. Only
  the scrypt hash of a passcode is kept. epoch goes up when a passcode changes
  or a player is switched off, which signs out every device they were on.
  parent_ok_at is when Remi recorded that a parent said yes.

  Jaiye's saves stay where they are, in openrun_saves. Everyone else's go in
  openrun_player_saves, with the same one row per slot per day.

  openrun_room holds the unguessable name of the live channel players meet in.
  It changes whenever somebody is removed.

  Only adds. RLS is on with no policies: only server code using the service
  role can read or write any of it.
*/

create table if not exists openrun_players (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9]{2,16}$'),
  name text not null check (char_length(name) between 2 and 20),
  kind text not null check (kind in ('jaiye', 'grownup', 'friend')),
  pass_hash text,
  epoch int not null default 0,
  active boolean not null default true,
  parent_ok_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  check (kind <> 'friend' or parent_ok_at is not null)
);
create unique index if not exists openrun_players_one_jaiye on openrun_players (kind) where kind = 'jaiye';

create table if not exists openrun_player_saves (
  player uuid not null references openrun_players (id) on delete cascade,
  slot int not null check (slot between 0 and 2),
  day date not null,
  at bigint not null,
  data jsonb,
  updated_at timestamptz not null default now(),
  primary key (player, slot, day)
);

create table if not exists openrun_room (
  id int primary key check (id = 1),
  topic uuid not null default gen_random_uuid()
);

alter table openrun_players enable row level security;
alter table openrun_player_saves enable row level security;
alter table openrun_room enable row level security;

insert into openrun_players (username, name, kind) values ('jaiye', 'Jaiye', 'jaiye') on conflict do nothing;
insert into openrun_room (id) values (1) on conflict do nothing;
