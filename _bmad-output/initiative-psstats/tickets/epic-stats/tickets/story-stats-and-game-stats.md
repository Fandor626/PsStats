---
id: 1
type: story
title: "Власник дивиться статистику й статистику гри"
parent: epic-stats
covers: ["R1","R2","R3","R4"]
sources: [docs/idea.md, _bmad-output/brief-psstats.md, _bmad-output/prd-psstats.md, _bmad-output/architecture-psstats.md]
companions: []
after: ["2.2"]
refined: true
hitl: false
risk: low
---

# Власник дивиться статистику й статистику гри

## Description

Власник відкриває загальну статистику та, натиснувши гру, її окрему статистику з порівнянням основного проходження і сюжету.

## Requirements

1. **Загальна статистика** (R1)
   **Given** власник має кілька ігор із сесіями
   **When** відкриває вкладку «Статистика»
   **Then** бачить усього годин, кількість ігор і години на гру, що збігаються з контрольним набором

2. **Перехід у статистику гри** (R2)
   **Given** відкрита вкладка «Статистика»
   **When** натискає гру
   **Then** відкривається її статистика, «Назад» повертає на вкладку

3. **Вміст статистики гри** (R2)
   **Given** гра має два проходження
   **When** власник дивиться статистику гри
   **Then** видно сесії, середню й найдовшу, період, проходження зі смугами й усі сесії

4. **Час проходження** (R3)
   **Given** основне проходження обрано
   **When** власник дивиться порівняння
   **Then** час основного проходження показано проти сюжету з різницею; решта проходжень лишається

5. **Регулярність** (R4)
   **Given** сесії у кількох місяцях
   **When** власник бачить показник
   **Then** видно кількість місяців поспіль із сесіями

## Boundaries

- Must not change: числа беруться з SQL-view, інтерфейс їх не перераховує.

## References

- parent — _bmad-output/initiative-psstats/tickets/epic-stats/epic-stats.md, Requirements
- design — _bmad-output/EXPERIENCE.md, «Статистика гри»
- design — https://claude.ai/artifact/81EkCL9zEUtS16aEG9rBjb
- architecture — _bmad-output/architecture-psstats.md, AD-3

## Notes

- Open question: OQ-6 середня оцінка й розподіл по зірках — рішення власника перед історією.
- Open question: OQ-5 години сесії через північ у місячній статистиці — від дати початку.
