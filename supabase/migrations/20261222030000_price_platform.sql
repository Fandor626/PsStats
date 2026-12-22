-- PR D: ціна гри (грн) і платформа проходження.
alter table public.games add column price_uah numeric(8,2) check (price_uah is null or price_uah >= 0);

alter table public.playthroughs
  add column platform text not null default 'ps4'
  check (platform in ('ps4', 'ps5', 'pc', 'switch', 'xbox', 'other'));

-- Вартість години: ціна ÷ години; менше 10 хв гри — показник ще не має сенсу.
create view public.game_costs with (security_invoker = true) as
select
  g.id as game_id,
  g.price_uah,
  gt.total_seconds,
  case when g.price_uah is not null and gt.total_seconds >= 600
    then round(g.price_uah / (gt.total_seconds / 3600.0), 2) end as cost_per_hour_uah
from public.games g
join public.game_totals gt on gt.game_id = g.id;

create view public.platform_totals with (security_invoker = true) as
select
  p.platform,
  coalesce(sum(s.duration_seconds), 0)::bigint as total_seconds,
  count(s.id)::integer as sessions_count,
  count(distinct p.game_id)::integer as games_count
from public.playthroughs p
left join public.sessions s on s.playthrough_id = p.id
group by p.platform;

grant select on public.game_costs, public.platform_totals to authenticated;
