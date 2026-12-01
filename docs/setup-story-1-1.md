# Запуск історії 1.1 (перший запуск)

Код написано без запуску (у середовищі розробки не було npm). Усе нижче виконує власник.

## 1. Залежності й перевірка збірки
```bash
cd ~/pet-projects/PsStats
git pull
npm install
npm run typecheck
npm run build
```
Помилки типів або збірки скопіюй у чат: виправлю. Після `npm install` закоміть `package-lock.json`.

## 2. Supabase
1. supabase.com → New project (регіон ближче до тебе, наприклад Frankfurt).
2. SQL Editor → встав вміст `supabase/migrations/20261201000000_init.sql` → Run.
3. Authentication → Sign In / Providers → Email: **вимкнути «Allow new users to sign up»** (реєстрація закрита).
4. Authentication → Users → Add user: твоя пошта й пароль (Auto Confirm).
5. Project Settings → API: скопіюй Project URL і anon public key.

## 3. Локально
```bash
cp .env.example .env.local   # вписати URL і anon key
npm run dev
```
Відкрий http://localhost:3000 → має перекинути на «Вхід».

## 4. Vercel
Vercel → Add New Project → імпортуй репозиторій. Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Node.js версію вибери 24.x (Project Settings → General).

## 5. Будильник
GitHub → репозиторій → Settings → Secrets and variables → Actions: `SUPABASE_URL`, `SUPABASE_ANON_KEY`. Потім Actions → keepalive → Run workflow і перевір, що журнал зелений.

## 6. Ручні перевірки (критерії історії)
- Без входу: відкрий сайт в анонімному вікні → перекидає на вхід; `/api/x` повертає 401.
- Увійди → порожня бібліотека → «+» → додай гру з фото → вона в сітці, працює пошук і сортування.
- Картка: постав 3 зірки → «Позначити улюбленою» → видно ♥; онови сторінку, оцінка лишилась.
- Напиши відгук, збережи, онови.
- Вистав `supabase/tests/rls.sql` у SQL Editor: `anon_sees` і `stranger_sees` = 0.
- Пошук по клієнтському коду (DevTools → Sources): service-role ключа немає.

## Відомі відхилення від архітектури
- Улюблена = `rating 6` (AD-9), тому «зняти з улюблених» повертає 5 зірок, а не попередню оцінку.
- Обкладинки лежать у приватному бакеті `covers`, посилання підписуються на сервері на 1 год.
