import { test } from "node:test"
import assert from "node:assert/strict"
import { redirectTrust } from "../mcp-consent.ts"

test("reconhece os clientes web pelo endereço que recebe o código", () => {
  assert.deepEqual(redirectTrust("claude.ai"), { kind: "conhecido", name: "Claude" })
  assert.deepEqual(redirectTrust("chatgpt.com"), { kind: "conhecido", name: "ChatGPT" })
  assert.deepEqual(redirectTrust("Claude.AI"), { kind: "conhecido", name: "Claude" })
})

test("endereço parecido com o de um cliente conhecido não passa", () => {
  assert.deepEqual(redirectTrust("claude.ai.atacante.tld"), { kind: "desconhecido" })
  assert.deepEqual(redirectTrust("falso-claude.ai"), { kind: "desconhecido" })
  assert.deepEqual(redirectTrust("chatgpt.com.br"), { kind: "desconhecido" })
})

test("aplicativo no próprio computador, com ou sem porta", () => {
  assert.deepEqual(redirectTrust("localhost:33418"), { kind: "local" })
  assert.deepEqual(redirectTrust("127.0.0.1:8080"), { kind: "local" })
  assert.deepEqual(redirectTrust("[::1]:5000"), { kind: "local" })
})

test("qualquer outro endereço é desconhecido", () => {
  assert.deepEqual(redirectTrust("exemplo.com"), { kind: "desconhecido" })
  assert.deepEqual(redirectTrust("10.0.0.5"), { kind: "desconhecido" })
})
