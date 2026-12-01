---
id: 2
type: story
title: "Власник може відновити свої дані"
parent: epic-stats
covers: ["R5"]
sources: [docs/idea.md, _bmad-output/brief-psstats.md, _bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md]
companions: []
after: ["2.1"]
refined: true
hitl: true
risk: medium
---

# Власник може відновити свої дані

## Description

Щотижня дані експортуються в приватне сховище, а власник один раз перевіряє відновлення на чистій базі. Людина дає секрети для експорту.

## Requirements

1. **Експорт за розкладом** (R5)
   **Given** налаштовано щотижневий запуск
   **When** настає час запуску
   **Then** з’являється файл експорту з усіма таблицями без секретів у журналі

2. **Відновлення** (R5)
   **Given** є експорт і чиста база
   **When** власник виконує відновлення за інструкцією
   **Then** дані збігаються з оригіналом за кількістю рядків і сумами годин

## Boundaries

- Must not change: експорт не потрапляє в публічне сховище.

## References

- parent — _bmad-output/initiative-psstats/tickets/epic-stats/epic-stats.md, Requirements
- architecture — _bmad-output/architecture-psstats.md, AD-7

## Notes

- hitl: власник додає секрети для експорту в GitHub Secrets і зберігає приватне сховище.
- Check beyond criteria: один реальний тест відновлення, дата записується в Notes епіку.
