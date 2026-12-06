-- ============================================================
--  Stardust database setup. Paste ALL of this into
--  Supabase → SQL Editor → New query → Run. Safe to run again.
-- ============================================================

-- One simple table holds everything the app saves.
-- Each row = one "record" (e.g. today's check-in, your habit list).
create table if not exists public.kv (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  key        text        not null,
  value      jsonb       not null,
  updated_at timestamptz not null,               -- when you changed it (on your phone or PC)
  synced_at  timestamptz not null default now(), -- when the database received it
  primary key (user_id, key)
);

create index if not exists kv_user_synced on public.kv (user_id, synced_at);

-- Stamp every save with the database's own clock, and never let an
-- older change overwrite a newer one.
create or replace function public.kv_touch() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return old;
  end if;
  new.synced_at := now();
  return new;
end $$;

drop trigger if exists kv_touch on public.kv;
create trigger kv_touch before insert or update on public.kv
  for each row execute function public.kv_touch();

-- SECURITY: Row Level Security means each signed-in person can only
-- ever see and change their own rows. Nobody else, even with your key.
alter table public.kv enable row level security;

drop policy if exists "read own"   on public.kv;
drop policy if exists "insert own" on public.kv;
drop policy if exists "update own" on public.kv;
drop policy if exists "delete own" on public.kv;

create policy "read own"   on public.kv for select to authenticated using (auth.uid() = user_id);
create policy "insert own" on public.kv for insert to authenticated with check (auth.uid() = user_id);
create policy "update own" on public.kv for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own" on public.kv for delete to authenticated using (auth.uid() = user_id);

-- Only signed-in users may touch the table at all.
revoke all on public.kv from anon;
grant select, insert, update, delete on public.kv to authenticated;
