import { test } from "node:test"
import assert from "node:assert/strict"
import { TERMS_VERSION, needsTermsAcceptance } from "../legal.ts"

test("conta sem aceite precisa aceitar", () => {
  assert.equal(needsTermsAcceptance(null), true)
  assert.equal(needsTermsAcceptance(undefined), true)
})

test("aceite de versão antiga precisa aceitar de novo", () => {
  assert.equal(needsTermsAcceptance("2000-01-01"), true)
})

test("aceite da versão vigente segue direto", () => {
  assert.equal(needsTermsAcceptance(TERMS_VERSION), false)
})
