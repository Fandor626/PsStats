-- Ручний тест захисту (історія 1.1, вимога 5). Запускати в Supabase → SQL Editor
-- ПІСЛЯ того, як додано хоча б одну гру від імені власника.
-- Очікування: anon і «чужий» користувач бачать 0 рядків і не можуть вставити.
begin;
set local role anon;
select count(*) as anon_sees from public.games;               -- має бути 0
do $$ begin
  insert into public.games (user_id, title) values (gen_random_uuid(), 'x');
  raise exception 'ПРОВАЛ: anon вставив рядок';
exception when others then raise notice 'OK: вставку відхилено (%)', sqlerrm;
end $$;
rollback;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';  -- «чужий» користувач
select count(*) as stranger_sees from public.games;           -- має бути 0
rollback;
