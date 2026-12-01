-- Історія 1.2: джерела полів, посилання на джерело, кеш і ліміт оцінок ШІ.

alter table public.games
  add column field_sources jsonb not null default '{}'::jsonb,   -- {"developer":"manual","story_hours":"ai_estimate",...}
  add column source_url text;                                    -- сторінка в RAWG або імпортована сторінка

create table public.ai_estimates (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,                                             -- «назва|рік», нижній регістр
  hours numeric(6,1) not null check (hours > 0 and hours <= 300),
  model text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.ai_usage (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (user_id, day)
);

alter table public.ai_estimates enable row level security;
alter table public.ai_usage enable row level security;
grant select, insert, update, delete on public.ai_estimates, public.ai_usage to authenticated;

create policy ai_estimates_owner on public.ai_estimates
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ai_usage_owner on public.ai_usage
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Забирає один виклик із добового ліміту (доба за Києвом). true — дозволено.
create function public.consume_ai_quota(max_calls integer) returns boolean
language plpgsql as $$
declare
  d date := (now() at time zone 'Europe/Kiev')::date;
  used integer;
begin
  insert into public.ai_usage (user_id, day, calls) values (auth.uid(), d, 0)
    on conflict (user_id, day) do nothing;
  update public.ai_usage set calls = calls + 1
    where user_id = auth.uid() and day = d and calls < max_calls
    returning calls into used;
  return used is not null;
end $$;

grant execute on function public.consume_ai_quota(integer) to authenticated;
revoke execute on function public.consume_ai_quota(integer) from anon, public;
