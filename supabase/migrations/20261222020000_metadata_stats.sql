-- PR C: більше метаданих, полиці, дата проходження, цілі та представлення для розширеної статистики.

alter table public.games
  add column rawg_id integer,
  add column released_year smallint,
  add column genres text[] not null default '{}',
  add column platforms text[] not null default '{}',
  add column shelf text not null default 'library' check (shelf in ('library', 'backlog', 'wishlist'));

alter table public.playthroughs add column completed_at timestamptz;
-- Для вже пройдених проходжень точної дати немає: беремо дату створення як найкраще наближення.
update public.playthroughs set completed_at = created_at where status = 'completed' and completed_at is null;

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  monthly_goal_hours numeric(5,1) check (monthly_goal_hours is null or (monthly_goal_hours > 0 and monthly_goal_hours <= 744))
);
alter table public.settings enable row level security;
grant select, insert, update, delete on public.settings to authenticated;
create policy settings_owner on public.settings
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Дні за Києвом (за датою початку сесії, OQ-5).
create view public.daily_totals with (security_invoker = true) as
select
  to_char((started_at at time zone 'Europe/Kiev')::date, 'YYYY-MM-DD') as day,
  sum(duration_seconds)::bigint as total_seconds,
  count(*)::integer as sessions_count
from public.sessions
group by 1;

-- Серії днів поспіль: найдовша й поточна (поточна — якщо остання сесія сьогодні або вчора).
create view public.day_streaks with (security_invoker = true) as
with days as (
  select distinct (started_at at time zone 'Europe/Kiev')::date as d from public.sessions
),
grp as (
  select d, d - (row_number() over (order by d))::integer as g from days
),
runs as (
  select min(d) as s, max(d) as e, count(*)::integer as n from grp group by g
)
select
  coalesce((select max(n) from runs), 0)::integer as longest_days,
  coalesce((
    select n from runs
    where e >= ((now() at time zone 'Europe/Kiev')::date - 1)
    order by e desc limit 1
  ), 0)::integer as current_days;

create view public.weekday_totals with (security_invoker = true) as
select
  extract(isodow from started_at at time zone 'Europe/Kiev')::integer as weekday, -- 1 = понеділок
  sum(duration_seconds)::bigint as total_seconds,
  count(*)::integer as sessions_count
from public.sessions
group by 1;

create view public.hour_totals with (security_invoker = true) as
select
  extract(hour from started_at at time zone 'Europe/Kiev')::integer as hour,
  sum(duration_seconds)::bigint as total_seconds,
  count(*)::integer as sessions_count
from public.sessions
group by 1;

create view public.genre_totals with (security_invoker = true) as
select
  genre,
  sum(gt.total_seconds)::bigint as total_seconds,
  count(*)::integer as games_count
from public.games g
cross join lateral unnest(g.genres) as genre
join public.game_totals gt on gt.game_id = g.id
group by genre;

create view public.completion_stats with (security_invoker = true) as
select
  count(*) filter (where status = 'completed')::integer as completed_count,
  count(*)::integer as playthroughs_count,
  count(distinct game_id) filter (where status = 'completed')::integer as completed_games
from public.playthroughs;

create view public.yearly_summary with (security_invoker = true) as
select
  extract(year from s.started_at at time zone 'Europe/Kiev')::integer as year,
  sum(s.duration_seconds)::bigint as total_seconds,
  count(*)::integer as sessions_count,
  count(distinct p.game_id)::integer as games_played
from public.sessions s
join public.playthroughs p on p.id = s.playthrough_id
group by 1;

create view public.yearly_game_totals with (security_invoker = true) as
select
  extract(year from s.started_at at time zone 'Europe/Kiev')::integer as year,
  p.game_id,
  sum(s.duration_seconds)::bigint as total_seconds
from public.sessions s
join public.playthroughs p on p.id = s.playthrough_id
group by 1, 2;

create view public.yearly_completed with (security_invoker = true) as
select
  extract(year from completed_at at time zone 'Europe/Kiev')::integer as year,
  count(*)::integer as completed_count
from public.playthroughs
where status = 'completed' and completed_at is not null
group by 1;

grant select on public.daily_totals, public.day_streaks, public.weekday_totals, public.hour_totals,
  public.genre_totals, public.completion_stats, public.yearly_summary, public.yearly_game_totals,
  public.yearly_completed to authenticated;
