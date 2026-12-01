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

---

# Додатково для історії 1.2 (метадані)

1. **Міграція:** SQL Editor → виконай `supabase/migrations/20261201010000_metadata.sql`.
2. **Ключі** (лише сервер, у `.env.local` і в Vercel → Environment Variables, без `NEXT_PUBLIC_`):
   - `RAWG_API_KEY`: https://rawg.io/apidocs → Get API Key.
   - `GEMINI_API_KEY`: https://aistudio.google.com/apikey.
   - `GEMINI_MODEL`: перевір в AI Studio, яка безкоштовна модель доступна сьогодні; значення за замовчуванням `gemini-2.5-flash` може бути застарілим.
3. `npm install` (додано `server-only`), `npm run typecheck`, `npm run build`, `npm test` (6 тестів захисту від SSRF і парсера).
4. **Ручні перевірки:**
   - «+» → назва «Stray» → «Знайти» → обрати → є обкладинка, розробник, видавець, опис, час із позначкою «оцінка ШІ», посилання «Дані з RAWG».
   - Змінити розробника → зберегти → у Supabase: `field_sources.developer = "manual"`, `manual_edit_count = 1`.
   - Прибрати `GEMINI_API_KEY` → поле часу порожнє з підказкою, гра зберігається.
   - Повторне додавання тієї ж гри не витрачає ліміт (кеш `ai_estimates`); `ai_usage.calls` ≤ 20 за добу.
   - Посилання `http://localhost`, `http://127.0.0.1`, `http://169.254.169.254` → «Встав повне посилання…» або «Не вдалося прочитати сторінку».
   - DevTools → Network: у запитах і в JS немає ключів RAWG/Gemini.
   - **Якість (OKR-2):** додай 5–10 своїх ігор, порахуй, у скількох оцінка часу сюжету й інші поля пройшли без правок (мета ≥ 80%).

---

# Додатково для історії 2.1 (сесії)

1. Міграція `supabase/migrations/20261201020000_sessions.sql` у SQL Editor (таблиця `sessions`, вʼю `playthrough_totals`, `game_totals`).
2. `npm test`: 12 тестів часової математики (три комбінації, північ, літній і зимовий час, перекриття, суми).
3. Ручні перевірки: картка гри → «+ Додати сесію» → заповни два поля, третє рахується; кінець раніше початку блокує збереження; сесія через північ дає 2 г; дві перекриті сесії зберігаються; видали сесію й відміни протягом 5 с; суми на картці й у бібліотеці збігаються.
4. Протокол швидкості: `docs/okr1-protocol.md`.
