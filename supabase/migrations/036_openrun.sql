/*
  Migration 036: Open Run, Jaiye's basketball game.

  The game's files are not in this repo, because the repo is public and the
  songs are licensed. They live in the private openrun bucket, named by the
  sha256 of their stored bytes. openrun_releases says which files make up each
  version. The newest row is the live one, so going back a version means
  deleting the newest row.

  openrun_saves keeps one row per save slot per day, so a bad save can be
  undone. The newest "at" for a slot is the current save. data is null when
  he deletes a saved game.

  openrun_tickets holds the hash of a short-lived upload ticket. Only somebody
  who can already write to this database can make one.

  Only adds. RLS is on with no policies: only server code using the service
  role can read or write any of it.
*/

create table if not exists openrun_saves (
  slot int not null check (slot between 0 and 2),
  day date not null,
  at bigint not null,
  data jsonb,
  updated_at timestamptz not null default now(),
  primary key (slot, day)
);

create table if not exists openrun_releases (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  note text,
  files jsonb not null
);

create table if not exists openrun_tickets (
  hash text primary key,
  expires_at timestamptz not null
);

create table if not exists openrun_asks (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now()
);
create index if not exists openrun_asks_created_idx on openrun_asks (created_at);

alter table openrun_saves enable row level security;
alter table openrun_releases enable row level security;
alter table openrun_tickets enable row level security;
alter table openrun_asks enable row level security;

insert into storage.buckets (id, name, public) values ('openrun', 'openrun', false)
on conflict (id) do nothing;
