-- Table de la progression des comptes (une ligne par élève).
-- À coller une fois dans Supabase : SQL Editor > New query > Run.

create table if not exists public.progression (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Chaque élève ne voit et ne modifie que sa propre ligne.
alter table public.progression enable row level security;

drop policy if exists "lire sa progression" on public.progression;
drop policy if exists "creer sa progression" on public.progression;
drop policy if exists "modifier sa progression" on public.progression;

create policy "lire sa progression" on public.progression
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "creer sa progression" on public.progression
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "modifier sa progression" on public.progression
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update on public.progression to authenticated;
revoke all on public.progression from anon;
