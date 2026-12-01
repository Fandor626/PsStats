-- Історія 2.1: сесії та суми. Початок і кінець у UTC — джерело істини, тривалість похідна (AD-2).
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  playthrough_id uuid not null references public.playthroughs(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_seconds integer generated always as (extract(epoch from (ended_at - started_at))::integer) stored,
  comment text check (comment is null or char_length(comment) <= 2000),
  created_at timestamptz not null default now(),
  check (ended_at > started_at)
  -- Перекриття між сесіями дозволені навмисно: жодних exclusion-обмежень.
);

create index sessions_playthrough_idx on public.sessions (playthrough_id, started_at desc);
create index sessions_user_started_idx on public.sessions (user_id, started_at desc);

alter table public.sessions enable row level security;
grant select, insert, update, delete on public.sessions to authenticated;
create policy sessions_owner on public.sessions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- AD-3: суми рахує база. Гра = сума проходжень, проходження = сума сесій, без дедублікації.
create view public.playthrough_totals with (security_invoker = true) as
select
  p.id as playthrough_id,
  p.game_id,
  count(s.id)::integer as sessions_count,
  coalesce(sum(s.duration_seconds), 0)::bigint as total_seconds,
  coalesce(max(s.duration_seconds), 0)::integer as longest_seconds,
  min(s.started_at) as first_started_at,
  max(s.ended_at) as last_ended_at
from public.playthroughs p
left join public.sessions s on s.playthrough_id = p.id
group by p.id;

create view public.game_totals with (security_invoker = true) as
select
  g.id as game_id,
  coalesce(sum(pt.total_seconds), 0)::bigint as total_seconds,
  coalesce(sum(pt.sessions_count), 0)::integer as sessions_count,
  max(pt.last_ended_at) as last_played_at
from public.games g
left join public.playthrough_totals pt on pt.game_id = g.id
group by g.id;

grant select on public.playthrough_totals, public.game_totals to authenticated;
