-- ============================================================
--  Stardust · Stage 5: phone reminders and the weekly email
--  Paste all of this into Supabase → SQL Editor → New query → Run.
--  Safe to run more than once.
-- ============================================================

-- Each phone or computer that has reminders turned on
create table if not exists public.push_subs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  device text,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "my devices" on public.push_subs;
create policy "my devices" on public.push_subs
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
revoke all on public.push_subs from anon;

-- A note of what was already sent today, so nothing arrives twice.
-- No policies on purpose: only the reminder function (server side) uses this table.
create table if not exists public.push_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  tag text not null,
  day date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, tag, day)
);
alter table public.push_log enable row level security;
revoke all on public.push_log from anon, authenticated;

-- Tidy up: forget send notes older than 60 days
create or replace function public.push_log_tidy() returns void language sql security definer set search_path = public as $$
  delete from public.push_log where day < current_date - 60;
$$;
