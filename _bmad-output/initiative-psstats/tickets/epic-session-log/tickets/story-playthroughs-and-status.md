---
id: 2
type: story
title: "Власник веде проходження гри"
parent: epic-session-log
covers: ["R5"]
sources: [docs/idea.md, _bmad-output/brief-psstats.md, _bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md]
companions: []
after: [1]
refined: true
hitl: false
risk: low
---

# Власник веде проходження гри

## Description

Власник починає нове проходження, позначає проходження пройденим чи закинутим, обирає основне, пише нотатку й бачить статистику проходження.

## Requirements

1. **Нове проходження** (R5)
   **Given** гра має проходження 1
   **When** власник натискає «Нове проходження»
   **Then** створюється проходження 2 «У процесі», старе зберігає свій стан

2. **Статус вручну** (R5)
   **Given** проходження «У процесі»
   **When** власник натискає «Позначити пройденою» або «Закинути»
   **Then** статус змінюється, автоматично нічого не позначається

3. **Основне проходження** (R5)
   **Given** два пройдені проходження
   **When** власник обирає друге основним
   **Then** картка гри показує час саме другого; без вибору береться найшвидше з пройдених

4. **Нотатка проходження** (R5)
   **Given** відкрите проходження
   **When** власник пише «де зупинився»
   **Then** нотатка зберігається окремо від відгуку про гру

5. **Статистика проходження** (R5)
   **Given** проходження має сесії
   **When** власник відкриває екран проходження
   **Then** видно години, кількість сесій, середню й найдовшу, період грав

## Boundaries

- Must not change: усі проходження зберігаються й показуються (INV-1b).

## References

- parent — _bmad-output/initiative-psstats/tickets/epic-session-log/epic-session-log.md, Requirements
- design — _bmad-output/EXPERIENCE.md, «Проходження» і «Зміни після огляду макета»
- design — https://claude.ai/artifact/81EkCL9zEUtS16aEG9rBjb
- architecture — _bmad-output/architecture-psstats.md, AD-3

## Notes

- Open question: OQ-1 основне за замовчуванням — припущення підтвердити з власником під час перегляду.
