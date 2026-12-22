-- PR A: журнал резервних копій (лічильники, без даних). Пише лише service-role із GitHub Actions.
create table public.backup_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  counts jsonb not null,
  session_seconds bigint not null
);

alter table public.backup_log enable row level security;
-- Застосунок односекретний (реєстрацію вимкнено): увійшов користувач може лише читати лічильники.
grant select on public.backup_log to authenticated;
create policy backup_log_read on public.backup_log for select to authenticated using (true);
