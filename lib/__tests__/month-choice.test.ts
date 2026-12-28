import { test } from "node:test"
import assert from "node:assert/strict"
import { resolveMonthChoice, serializeMonthChoice } from "../month-choice.ts"
import { getCurrentPlanMonthKey } from "../period.ts"

test("mês escolhido vale enquanto o mês não vira", () => {
  assert.equal(resolveMonthChoice(serializeMonthChoice("2026-09", "2026-11"), "2026-11"), "2026-09")
})

test("virou o mês, o seletor vira junto", () => {
  const stored = serializeMonthChoice("2026-11", "2026-11")
  assert.equal(resolveMonthChoice(stored, "2026-12"), "2026-12")
  // Vale também para quem estava olhando um mês futuro.
  assert.equal(resolveMonthChoice(serializeMonthChoice("2027-03", "2026-12"), "2027-01"), "2027-01")
})

test("mês que começa no dia 5 só vira no dia 5", () => {
  const stored = serializeMonthChoice("2026-10", getCurrentPlanMonthKey(5, new Date(2026, 10, 20)))
  assert.equal(resolveMonthChoice(stored, getCurrentPlanMonthKey(5, new Date(2026, 11, 4))), "2026-10")
  assert.equal(resolveMonthChoice(stored, getCurrentPlanMonthKey(5, new Date(2026, 11, 5))), "2026-12")
})

test("sem escolha, no formato antigo ou com valor inválido, usa o mês atual", () => {
  for (const stored of [null, "", "2026-11", "{quebrado", "null", "{}", '{"month":"2026-13","chosenIn":"2026-12"}']) {
    assert.equal(resolveMonthChoice(stored, "2026-12"), "2026-12", String(stored))
  }
})
