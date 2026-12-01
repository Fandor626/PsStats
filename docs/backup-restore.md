# Резервна копія й відновлення (історія 3.2, AD-7)

## Що відбувається щотижня
GitHub Actions `backup` (неділя ~05:23 UTC, або вручну: Actions → backup → Run workflow) експортує таблиці `games`, `playthroughs`, `sessions`, `ai_estimates` у JSON, **шифрує** (AES-256, `openssl`) і завантажує як артефакт `psstats-export` на 90 днів. У журналі видно лише кількість рядків і суму секунд сесій, без даних і ключів.

## Одноразове налаштування (власник)
GitHub → Settings → Secrets and variables → Actions:
- `SUPABASE_URL`: той самий Project URL.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase → Project Settings → API → `service_role` (секретний ключ; **ніде більше його не використовуй**, у Vercel й `.env.local` його немає).
- `EXPORT_PASSPHRASE`: довга випадкова фраза. Збережи її в менеджері паролів: без неї архів не відкрити.

Запусти `backup` вручну й перевір, що журнал зелений, а артефакт зʼявився.

## Відновлення на чистій базі
1. Новий проєкт Supabase (або чистий для тесту). SQL Editor → по черзі всі файли з `supabase/migrations/`.
2. Authentication → Users → створи власника, скопіюй його `UUID`.
3. Завантаж артефакт зі сторінки запуску й розшифруй:
   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -in psstats-export-YYYY-MM-DD.json.enc -out export.json
   ```
4. Відтвори дані:
   ```bash
   SUPABASE_URL=https://НОВИЙ.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
     node scripts/restore.mjs export.json <UUID-власника>
   ```
5. Скрипт сам звіряє кількість рядків і суму секунд сесій з експортом і друкує `ЗБІГАЄТЬСЯ ✓` або `НЕ ЗБІГАЄТЬСЯ ✗` (код виходу 2).
6. Видали `export.json` (там усі твої дані відкритим текстом).

## Журнал перевірок відновлення
| Дата | Куди відновлено | Результат | Примітка |
|---|---|---|---|
| | | | |

Мета історії: одна реальна перевірка відновлення, дата записана вище.
