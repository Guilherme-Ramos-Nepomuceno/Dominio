import { test } from "node:test"
import assert from "node:assert/strict"
import { coupleOutcome, coupleOutcomeText, leaveCoupleText } from "../couple-exit.ts"

const me = { id: "me", name: "Ana", email: "ana@x.com", accountType: "PERSONAL" as const }
const partner = { id: "p", name: "Bruno", email: "bruno@x.com", accountType: "PERSONAL" as const }
const couple = { id: "c", name: "Casal", email: "couple-f@internal.dominio.app", accountType: "COUPLE" as const }

test("sem família, nada a dizer sobre casal", () => {
  assert.deepEqual(coupleOutcome(undefined, "me"), { kind: "none" })
  assert.deepEqual(coupleOutcome([me], "me"), { kind: "none" })
  assert.equal(coupleOutcomeText({ kind: "none" }), null)
})

test("com parceiro e conta do casal: a conta do casal fica com quem fica", () => {
  const outcome = coupleOutcome([me, partner, couple], "me")
  assert.deepEqual(outcome, { kind: "leaves", partnerName: "Bruno", hasCoupleAccount: true })
  assert.match(coupleOutcomeText(outcome)!, /conta do casal fica com Bruno/)
})

test("com parceiro sem conta do casal: só sai", () => {
  const outcome = coupleOutcome([me, partner], "me")
  assert.equal(coupleOutcomeText(outcome), "Você sai do casal, e Bruno deixa de ver seus dados.")
})

test("parceiro sem nome aparece pelo e-mail", () => {
  const outcome = coupleOutcome([me, { ...partner, name: null }], "me")
  assert.deepEqual(outcome, { kind: "leaves", partnerName: "bruno@x.com", hasCoupleAccount: false })
})

test("última pessoa com conta do casal: a conta do casal vai junto", () => {
  const outcome = coupleOutcome([me, couple], "me")
  assert.deepEqual(outcome, { kind: "deletes-couple" })
  assert.match(coupleOutcomeText(outcome)!, /também é apagada/)
})

test("sair do casal: diz que a conta do casal fica com quem fica", () => {
  const text = leaveCoupleText(coupleOutcome([me, partner, couple], "me"))!
  assert.match(text, /Bruno deixa de ver seus dados e você deixa de ver os dele/)
  assert.match(text, /conta do casal fica com Bruno/)
})

test("sair do casal sendo a última pessoa: a conta do casal é apagada", () => {
  assert.match(leaveCoupleText(coupleOutcome([me, couple], "me"))!, /conta do casal é apagada/)
  assert.equal(leaveCoupleText({ kind: "none" }), null)
})
