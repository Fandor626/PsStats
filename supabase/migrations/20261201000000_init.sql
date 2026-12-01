-- PsStats, історія 1.1: ігри, проходження, обкладинки. Усе під RLS за власником (AD-4).

create table public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  developer text,
  publisher text,
  description text,
  story_hours numeric(6,1) check (story_hours is null or story_hours >= 0),
  cover_path text,
  cover_url text,
  rating smallint check (rating between 1 and 6),          -- AD-9: 6 = улюблена
  review text,                                              -- відгук про гру
  primary_playthrough_id uuid,
  metadata_source text not null default 'manual'
    check (metadata_source in ('rawg', 'ai_estimate', 'url', 'manual')),
  manual_edit_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.playthroughs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  name text,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed', 'abandoned')),
  note text,                                                -- «Де зупинився»
  created_at timestamptz not null default now()
);

alter table public.games
  add constraint games_primary_playthrough_fk
  foreign key (primary_playthrough_id) references public.playthroughs(id) on delete set null;

create index games_user_idx on public.games (user_id, created_at desc);
create index playthroughs_game_idx on public.playthroughs (game_id);

create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger games_set_updated_at before update on public.games
  for each row execute function public.set_updated_at();

-- RLS: лише власник. Для ролі anon політик немає, тому вона бачить 0 рядків і нічого не вставить
-- (запит «будильника» з anon-ключем отримує 200 і порожній список — це й потрібно, див. AD-7).
alter table public.games enable row level security;
alter table public.playthroughs enable row level security;

grant select, insert, update, delete on public.games, public.playthroughs to authenticated;

create policy games_owner on public.games
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy playthroughs_owner on public.playthroughs
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Сховище обкладинок: приватний бакет, файл лежить у папці з id власника.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy covers_owner on storage.objects
  for all to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
