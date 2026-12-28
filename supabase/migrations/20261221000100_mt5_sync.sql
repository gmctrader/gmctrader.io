create extension if not exists pgcrypto;

create table if not exists public.mt5_pairing_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mt5_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_login text not null,
  server text not null,
  currency text not null default '',
  account_mode text not null default 'unknown',
  account_label text not null default '',
  account_scope text not null default 'personal' check (account_scope = 'personal' or account_scope like 'prop:%'),
  token_hash text not null unique,
  active boolean not null default true,
  last_sync_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, account_login, server)
);

create table if not exists public.mt5_deals (
  connection_id uuid not null references public.mt5_connections(id) on delete cascade,
  deal_ticket bigint not null,
  position_id bigint not null default 0,
  deal_time timestamptz not null,
  deal_type text not null default '',
  deal_entry text not null default '',
  symbol text not null default '',
  volume numeric not null default 0,
  price numeric not null default 0,
  profit numeric not null default 0,
  commission numeric not null default 0,
  swap numeric not null default 0,
  fee numeric not null default 0,
  balance_after numeric,
  comment text not null default '',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key(connection_id, deal_ticket)
);

create table if not exists public.mt5_account_snapshots (
  id bigint generated always as identity primary key,
  connection_id uuid not null references public.mt5_connections(id) on delete cascade,
  sampled_at timestamptz not null,
  balance numeric not null,
  equity numeric not null,
  margin numeric not null default 0,
  free_margin numeric not null default 0,
  unique(connection_id, sampled_at)
);

create index if not exists mt5_deals_time_idx on public.mt5_deals(connection_id, deal_time desc);
create index if not exists mt5_snapshots_time_idx on public.mt5_account_snapshots(connection_id, sampled_at desc);

alter table public.mt5_pairing_codes enable row level security;
alter table public.mt5_connections enable row level security;
alter table public.mt5_deals enable row level security;
alter table public.mt5_account_snapshots enable row level security;

revoke all on public.mt5_pairing_codes, public.mt5_connections, public.mt5_deals, public.mt5_account_snapshots from anon;
grant all on public.mt5_pairing_codes, public.mt5_connections, public.mt5_deals, public.mt5_account_snapshots to service_role;

drop policy if exists "users read own mt5 connections" on public.mt5_connections;
create policy "users read own mt5 connections" on public.mt5_connections for select to authenticated using (auth.uid() = user_id);
drop policy if exists "users update own mt5 connections" on public.mt5_connections;
create policy "users update own mt5 connections" on public.mt5_connections for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "users read own mt5 deals" on public.mt5_deals;
create policy "users read own mt5 deals" on public.mt5_deals for select to authenticated using (exists(select 1 from public.mt5_connections c where c.id=connection_id and c.user_id=auth.uid()));
drop policy if exists "users read own mt5 snapshots" on public.mt5_account_snapshots;
create policy "users read own mt5 snapshots" on public.mt5_account_snapshots for select to authenticated using (exists(select 1 from public.mt5_connections c where c.id=connection_id and c.user_id=auth.uid()));

create or replace function public.redeem_mt5_pairing_code(p_code_hash text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  update public.mt5_pairing_codes set used_at=now()
  where code_hash=p_code_hash and used_at is null and expires_at>now()
  returning user_id into v_user;
  return v_user;
end; $$;
revoke all on function public.redeem_mt5_pairing_code(text) from public, anon, authenticated;
grant execute on function public.redeem_mt5_pairing_code(text) to service_role;

grant select on public.mt5_connections, public.mt5_deals, public.mt5_account_snapshots to authenticated;
grant update(account_scope, account_label) on public.mt5_connections to authenticated;
