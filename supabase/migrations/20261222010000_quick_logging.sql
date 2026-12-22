-- PR B: таймер «Зараз граю» та ідемпотентні записи з офлайн-черги.

-- Не більше одного активного таймера на власника.
create table public.active_timers (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  playthrough_id uuid not null references public.playthroughs(id) on delete cascade,
  started_at timestamptz not null default now()
);

alter table public.active_timers enable row level security;
grant select, insert, update, delete on public.active_timers to authenticated;
create policy active_timers_owner on public.active_timers
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Ідентифікатор запису, створений на клієнті: повторна відправка з офлайн-черги не дублює сесію.
alter table public.sessions add column client_id uuid;
create unique index sessions_client_id_idx on public.sessions (user_id, client_id) where client_id is not null;
