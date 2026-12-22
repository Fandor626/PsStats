-- Тема інтерфейсу: зберігається в налаштуваннях, щоб збігатися на всіх пристроях.
alter table public.settings
  add column theme text not null default 'system' check (theme in ('system', 'light', 'dark'));
