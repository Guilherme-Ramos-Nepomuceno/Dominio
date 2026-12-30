import { test } from "node:test"
import assert from "node:assert/strict"
import { cardFromSuggestion, missingFromBank, paymentMethodForAccount, prefillNote, type PluggyCardSuggestion } from "../pluggy-account-card.ts"

const full: PluggyCardSuggestion = {
  name: "Ultravioleta",
  bankName: "nubank",
  lastDigits: "4321",
  kind: "CARD",
  hasCredit: true,
  hasDebit: false,
  limit: 5000,
  closingDate: 3,
  dueDate: 10,
}

test("sugestão completa vira cartão e não pede nada", () => {
  assert.deepEqual(cardFromSuggestion(full), { ...full, kind: "card" })
  assert.deepEqual(missingFromBank(full), [])
  assert.equal(prefillNote(full), "Preenchido com os dados do banco. Confira e salve.")
})

test("diz só o que o banco não informou", () => {
  assert.match(prefillNote({ ...full, dueDate: null }), /não informou o dia de vencimento:/)
  assert.match(prefillNote({ ...full, limit: null, closingDate: null, dueDate: null }), /o limite, o dia de fechamento e o dia de vencimento:/)
})

test("conta corrente não pede limite nem fatura", () => {
  const checking: PluggyCardSuggestion = { ...full, kind: "CHECKING", hasCredit: false, hasDebit: true, limit: null, closingDate: null, dueDate: null }
  assert.deepEqual(missingFromBank(checking), [])
  assert.equal(cardFromSuggestion(checking).kind, "checking")
})

test("cartão combinado: o lado vem do tipo da conta", () => {
  assert.equal(paymentMethodForAccount("CREDIT", { hasCredit: true, hasDebit: true }), "credit")
  assert.equal(paymentMethodForAccount("BANK", { hasCredit: true, hasDebit: true }), "debit")
  assert.equal(paymentMethodForAccount("CREDIT", { hasCredit: true, hasDebit: false }), "")
  assert.equal(paymentMethodForAccount("CREDIT", undefined), "")
})
