---
id: 3
type: epic
title: "Власник бачить статистику й не втрачає дані"
parent: initiative-psstats
covers: ["R3"]
sources: [docs/idea.md, _bmad-output/brief-psstats.md, _bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md]
companions: [_bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md, _bmad-output/EXPERIENCE.md, _bmad-output/DESIGN.md]
after: []
refined: true
risk: low
---

# Власник бачить статистику й не втрачає дані

## Description

Власник бачить загальну статистику й статистику кожної гри; дані мають резервну копію.

## Outcome

Власник бачить усі свої години, час проходження та історію й може відновити дані.

## Requirements

- R1 (PRD E03, INV-1): Сторінка статистики: усього годин, кількість ігор, години на гру.
- R2 (PRD E03): Екран статистики гри (з вкладки «Статистика» та з картки гри): сесії, середня й найдовша, період, проходження зі смугами, усі сесії, основне проходження проти сюжету.
- R3 (PRD E03, OQ-1): «Час проходження» береться з основного проходження; статистика всіх проходжень лишається доступною.
- R4 (PRD OKR-3): На сторінці статистики видно, скільки місяців поспіль є сесії.
- R5 (AD-7): Щотижневий експорт даних у приватне сховище й перевірене відновлення.

## Constraints

- INV-1…INV-4 і AD-1…AD-9 з [архітектури](../../../architecture-psstats.md) діють на всі історії.
- Інтерфейс українською (AD-8), темний, мобільний пріоритет ([DESIGN](../../../DESIGN.md)).

## Done when

1. Усі числа статистики збігаються із сесіями (контрольний набір даних).
2. Тап по грі на вкладці «Статистика» відкриває її статистику й «Назад» повертає туди ж.
3. Експорт виконується за розкладом, відновлення на чистій базі перевірено один раз.

## Boundaries

- Додавання сесій і статуси — epic-session-log.
- Must not change: суми рахує база, інтерфейс їх не перераховує.

## References

- parent — _bmad-output/initiative-psstats/initiative-psstats.md, Requirements
- design — _bmad-output/EXPERIENCE.md, «Статистика гри»
- architecture — _bmad-output/architecture-psstats.md, AD-3, AD-7

## Notes

- Open question: OQ-6 — чи показувати середню оцінку й розподіл по зірках.
- Open question: OQ-5 — години сесії через північ у статистиці по місяцях рахувати від дати початку (припущення: так).
- Decision: 2026-12-01 — немає окремого `prd-epic`: PRD і макет закривають поведінку, ставки хобі.
