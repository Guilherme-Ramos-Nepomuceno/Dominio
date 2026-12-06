import { test } from "node:test"
import assert from "node:assert/strict"
import { emailChangeNeedsPassword } from "../profile.ts"

test("pede a senha quando o e-mail muda", () => {
  assert.equal(emailChangeNeedsPassword("ana@exemplo.com", "ana.silva@exemplo.com"), true)
})

test("não pede a senha quando só mudam maiúsculas ou espaços, como a API compara", () => {
  assert.equal(emailChangeNeedsPassword("ana@exemplo.com", "  Ana@Exemplo.com "), false)
})

test("não pede a senha com o campo vazio: a API recusa o e-mail inválido antes", () => {
  assert.equal(emailChangeNeedsPassword("ana@exemplo.com", ""), false)
  assert.equal(emailChangeNeedsPassword("ana@exemplo.com", undefined), false)
})
