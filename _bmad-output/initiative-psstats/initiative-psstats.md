---
id: 1
type: initiative
title: "Власник PS4 веде журнал сесій і бачить свої години в іграх"
parent: none
sources: [docs/idea.md, _bmad-output/brief-psstats.md, _bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md]
companions: [_bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md, _bmad-output/EXPERIENCE.md, _bmad-output/DESIGN.md]
after: []
risk: medium
---

# Власник PS4 веде журнал сесій і бачить свої години в іграх

## Description

PsStats — особистий PWA для одного користувача: власник заносить ігрові сесії PS4 (консоль часу не рахує) і бачить години на проходження, на гру та загалом. Джерела: [PRD](../prd-psstats.md), [архітектура](../architecture-psstats.md), [UX](../EXPERIENCE.md).

## Outcome

Власник за хвилину записує сесію й довіряє цифрам годин, часу проходження та історії своїх ігор (OKR-1, OKR-2, OKR-3 з PRD).

## Requirements

- R1 (E01): Каталог ігор і метадані — власник входить, додає гру вручну чи за назвою з автометаданими, оцінює її й залишає відгук.
- R2 (E02): Журнал сесій — власник записує сесії в проходження, веде статуси, основне проходження й нотатки.
- R3 (E03): Статистика й збереження даних — загальна статистика, статистика гри, резервна копія.

## Constraints

- INV-1 Тривалість = кінець − початок; суми — прості суми сесій (AD-2, AD-3).
- INV-2 Дані лише власника (AD-4).
- INV-3 Ключі RAWG і Gemini лише на сервері (AD-5).
- INV-4 UTC у базі, Europe/Kiev у показі (AD-2).
- Нуль бюджету: безкоштовні плани Supabase, Vercel Hobby, RAWG, Gemini без пошуку.

## Done when

1. OKR-1 Good: додати сесію ≤ 1 хв (ручний хронометраж 5 сесій).
2. OKR-2 Good: ≥ 80% доданих ігор мають обкладинку, розробника, видавця й опис без ручної правки (`metadata_source`, `manual_edit_count`).
3. OKR-3 Passable: сесії записано щонайменше в одному місяці; Good — у трьох місяцях поспіль.
4. Сума годин гри збігається з сумою сесій на всіх екранах.
5. Є резервна копія, відновлення якої перевірено.

## Boundaries

- Поза межами: імпорт з PSN, кілька користувачів, соціальні функції, нативні застосунки, офлайн-запис.
- Touch point: Supabase (БД, вхід, сховище); owner: epic-games-catalog
- Touch point: RAWG, Gemini; owner: epic-games-catalog
- Tracer path: вхід → додати гру → записати сесію → побачити суму й статистику.

## References

- prd — _bmad-output/prd-psstats.md, Epic map
- architecture — _bmad-output/architecture-psstats.md, AD-1…AD-9
- design — _bmad-output/EXPERIENCE.md, _bmad-output/DESIGN.md
- design — https://claude.ai/artifact/81EkCL9zEUtS16aEG9rBjb (клікабельний макет)

## Notes

- Decision: 2026-12-01 — розбиття взято з Epic map PRD дослівно (E01–E03); зміна лише в порядку збірки: перша історія E01 (вхід і ручне додавання гри) стає першою сходинкою й для E02.
- Decision: 2026-12-01 — будильник Supabase (AD-7) входить в першу історію (проєкт не має засинати відразу після розгортання); резервна копія — окрема історія E03.
- Open question: OQ-1 основне проходження за замовчуванням (припущення — найшвидше з «пройдено»), хто чекає: E02 історія 2, E03.
- Open question: OQ-6 середня оцінка й розподіл по зірках у статистиці, хто чекає: E03.
- Open question: які сторінки-джерела підтримує імпорт за посиланням, хто чекає: E01 історія 2.
- Assumption: OKR-1 міряється вручну за протоколом, окремої телеметрії немає.
- Assumption: Vercel Hobby і безкоштовні плани RAWG/Gemini лишаються доступними; перевірити при розгортанні.
