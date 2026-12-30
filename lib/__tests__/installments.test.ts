import test from "node:test"
import assert from "node:assert/strict"
import { mayBeInstallment, seriesQuestion } from "../installments.ts"
import type { Transaction } from "../types.ts"

const tv = { id: "p3", description: "TV", amount: 100, categoryId: "casa", status: "pending", installments: 12, currentInstallment: 3 } as Transaction
const same = { description: "TV", amount: 100, categoryId: "casa" }
const series = { current: 3, installments: 12, count: 12, pendingCount: 10 }

test("parcela pelos campos ou pelo texto do banco", () => {
  assert.equal(mayBeInstallment(tv), true)
  assert.equal(mayBeInstallment({ description: "Loja", originalDescription: "LOJA PARC 03/12" }), true)
  assert.equal(mayBeInstallment({ description: "Padaria" }), false)
})

test("pergunta quando muda algo que vale para as outras", () => {
  const q = seriesQuestion(tv, { ...same, description: "Televisão", categoryId: "compras", amount: 120 }, series)
  assert.equal(q?.one, "Só esta (3/12)")
  assert.equal(q?.all, "Todas as 12 parcelas")
  assert.match(q!.allHint, /o nome e a categoria em todas, inclusive nas já pagas/)
  assert.match(q!.allHint, /valor muda só nas que ainda não foram pagas/)
})

test("não pergunta à toa", () => {
  assert.equal(seriesQuestion(tv, same, series), null)
  assert.equal(seriesQuestion(tv, { ...same, categoryId: null }, null), null)
  // Só o valor, e todas as outras já pagas.
  assert.equal(seriesQuestion(tv, { ...same, amount: 90 }, { ...series, pendingCount: 1 }), null)
})

test("banco que ainda não mandou todas: diz quantas estão no app", () => {
  assert.equal(seriesQuestion(tv, { ...same, description: "X" }, { ...series, count: 3 })?.all, "Todas as 3 que já estão no app")
})
