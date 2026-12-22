-- F2: пауза таймера. started_at — початок поточного відрізка, accumulated_seconds — вже відіграні відрізки.
alter table public.active_timers
  add column paused_at timestamptz,
  add column accumulated_seconds integer not null default 0 check (accumulated_seconds >= 0);
