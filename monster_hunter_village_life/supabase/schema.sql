-- Run once in the Supabase dashboard: SQL Editor, New query, paste, Run.
create table if not exists public.mhfarm_saves (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 100000),
  updated_at timestamptz not null default now()
);

-- Without this, anyone holding the public key could read every save.
alter table public.mhfarm_saves enable row level security;

create policy "read own save" on public.mhfarm_saves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "create own save" on public.mhfarm_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own save" on public.mhfarm_saves
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.mhfarm_saves from anon;
grant select, insert, update on public.mhfarm_saves to authenticated;
