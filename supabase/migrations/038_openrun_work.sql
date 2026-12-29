/*
  Migration 038: keep Jaiye's work from Open Run for good.

  The game puts what he does in his save, as a list that drops its oldest
  entries. openrun_work copies each entry out as saves come in, so nothing is
  lost when the list is trimmed or he starts a new game. id comes from the
  game and never repeats, so copying the same entry twice changes nothing.

  openrun_time is about how long he played each day, Pacific time. seconds
  counts the gaps between saves, and skips any gap longer than five minutes.

  Only Jaiye's own work goes in either table, never another player's.

  Only adds. RLS is on with no policies: only server code using the service
  role can read or write any of it.
*/

create table if not exists openrun_work (
  id text primary key check (char_length(id) between 1 and 80),
  done_at timestamptz not null,
  entry jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists openrun_work_done_idx on openrun_work (done_at desc);

create table if not exists openrun_time (
  day date primary key,
  seconds int not null default 0,
  last_at timestamptz not null default now()
);

alter table openrun_work enable row level security;
alter table openrun_time enable row level security;
