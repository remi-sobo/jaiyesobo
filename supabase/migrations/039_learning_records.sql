/*
  Migration 039: learning records.

  One place for what the kids make and what they're taught, by kid, month and
  subject. Everything lands here first. A parent picks the pieces that go to the
  family's Google Drive, and a month's picked pieces become its slides and the
  kid's talking notes there.

  record_items    one piece of work, or one thing taught
  record_files    its photos, videos and files, kept in the private bucket
  record_next     where a subject goes next, per kid and month
  record_months   the month's summary and its latest deck
  record_folders  Drive folder ids by path, so folders are reused, never doubled
  record_tickets  short-lived keys for adding records from outside the site

  Settings (the Drive folder, grades, school name) are in app_config under
  'records', because this repo is public.

  Only adds. RLS is on with no policies: only server code using the service
  role can read or write any of it.
*/

create table if not exists record_items (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references users(id),
  kind text not null default 'work' check (kind in ('work', 'lesson')),
  subject text not null,
  title text not null check (char_length(title) between 1 and 200),
  happened_on date not null,
  did text not null default '',
  shows text not null default '',
  quote text not null default '',
  body text not null default '',
  link text not null default '',
  /* Picked pieces go to Drive and onto the slides. Nothing goes until it's picked. */
  picked boolean not null default false,
  source text not null default 'page',
  source_key text,
  doc_drive_id text,
  doc_rev text,
  drive_folder text,
  drive_error text,
  synced_at timestamptz,
  claimed_at timestamptz,
  tried_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (kid_id, source_key)
);
create index if not exists record_items_month_idx on record_items (kid_id, happened_on);
create index if not exists record_items_unsynced_idx on record_items (tried_at) where synced_at is null;

create table if not exists record_files (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references record_items(id) on delete cascade,
  path text not null unique,
  name text not null,
  mime text not null,
  size bigint not null default 0,
  /* A still from a video, for its slide. Never copied to Drive. */
  poster boolean not null default false,
  sort int not null default 0,
  drive_id text,
  created_at timestamptz not null default now()
);
create index if not exists record_files_item_idx on record_files (item_id, sort);

create table if not exists record_next (
  kid_id uuid not null references users(id),
  month date not null,
  subject text not null,
  started text not null default '',
  focus text not null default '',
  why text not null default '',
  by_when text not null default '',
  updated_at timestamptz not null default now(),
  primary key (kid_id, month, subject)
);

create table if not exists record_months (
  kid_id uuid not null references users(id),
  month date not null,
  summary text not null default '',
  /* The day they meet the learning record teacher about this month. */
  meeting_on date,
  deck_path text,
  deck_link text,
  notes_link text,
  deck_count int not null default 0,
  deck_at timestamptz,
  primary key (kid_id, month)
);

create table if not exists record_folders (
  path text primary key,
  drive_id text not null,
  /* False for folders the family made, which the site can add to but not look up. */
  made boolean not null default true
);

create table if not exists record_tickets (
  hash text primary key,
  expires_at timestamptz not null
);

alter table record_items enable row level security;
alter table record_files enable row level security;
alter table record_next enable row level security;
alter table record_months enable row level security;
alter table record_folders enable row level security;
alter table record_tickets enable row level security;

insert into storage.buckets (id, name, public) values ('learning-records', 'learning-records', false)
on conflict (id) do nothing;
