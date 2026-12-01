-- Історія 3.1: усі числа статистики рахує база (AD-3); інтерфейс їх не перераховує.
-- Місяць сесії — за датою початку в Europe/Kiev (OQ-5).

create view public.overall_stats with (security_invoker = true) as
select
  (select count(*) from public.games)::integer as games_count,
  (select count(*) from public.sessions)::integer as sessions_count,
  (select coalesce(sum(duration_seconds), 0) from public.sessions)::bigint as total_seconds;

create view public.monthly_totals with (security_invoker = true) as
select
  to_char(date_trunc('month', started_at at time zone 'Europe/Kiev'), 'YYYY-MM') as month,
  sum(duration_seconds)::bigint as total_seconds,
  count(*)::integer as sessions_count
from public.sessions
group by 1;

-- Місяці поспіль із сесіями; поточний місяць без сесій ще не обриває ряд.
create view public.activity_streak with (security_invoker = true) as
with recursive months as (
  select distinct date_trunc('month', started_at at time zone 'Europe/Kiev')::date as m from public.sessions
),
chain as (
  select m, 1 as n from months
  where m = (select max(m) from months)
    and m >= (date_trunc('month', now() at time zone 'Europe/Kiev') - interval '1 month')::date
  union all
  select mo.m, c.n + 1 from chain c join months mo on mo.m = (c.m - interval '1 month')::date
)
select coalesce(max(n), 0)::integer as months_in_row from chain;

create view public.game_stats with (security_invoker = true) as
select
  g.id as game_id,
  coalesce(sum(s.duration_seconds), 0)::bigint as total_seconds,
  count(s.id)::integer as sessions_count,
  coalesce(round(avg(s.duration_seconds)), 0)::integer as avg_seconds,
  coalesce(max(s.duration_seconds), 0)::integer as longest_seconds,
  min(s.started_at) as first_started_at,
  max(s.ended_at) as last_ended_at,
  (select count(*) from public.playthroughs p where p.game_id = g.id)::integer as playthroughs_count
from public.games g
left join public.playthroughs p on p.game_id = g.id
left join public.sessions s on s.playthrough_id = p.id
group by g.id;

-- Основне проходження: явний вибір, а без нього найшвидше з пройдених (OQ-1).
create view public.game_primary with (security_invoker = true) as
select distinct on (g.id)
  g.id as game_id,
  p.id as playthrough_id,
  pt.total_seconds,
  (g.primary_playthrough_id is not null) as explicit
from public.games g
join public.playthroughs p on p.game_id = g.id
join public.playthrough_totals pt on pt.playthrough_id = p.id
where p.id = g.primary_playthrough_id
   or (g.primary_playthrough_id is null and p.status = 'completed')
order by g.id, pt.total_seconds asc, p.created_at asc;

grant select on public.overall_stats, public.monthly_totals, public.activity_streak,
  public.game_stats, public.game_primary to authenticated;
