-- One row per game. Only the "game" function (service role) can read or write it,
-- so no browser can ever see hidden state.
create table public.games (
  code text primary key check (code ~ '^[A-Z]{4}$'),
  v integer not null default 1,
  state jsonb not null,
  tokens jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.games enable row level security;
revoke all on public.games from anon, authenticated;
create index games_updated_at_idx on public.games (updated_at);
comment on table public.games is 'Last Torch games. No policies on purpose: server function access only.';
