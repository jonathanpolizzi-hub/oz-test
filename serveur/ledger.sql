-- carnet commun : une ligne par table (scores cumulés) ou par remboursement ; accès par le serveur seulement
create table public.poker_ledger (id text primary key, data jsonb not null, pids text[] not null, updated_at timestamptz not null default now());
alter table public.poker_ledger enable row level security;
