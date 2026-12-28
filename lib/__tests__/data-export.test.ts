import { test } from "node:test"
import assert from "node:assert/strict"
import { exportFileName } from "../data-export.ts"

test("nome do arquivo usa a data local, com zeros", () => {
  assert.equal(exportFileName(new Date(2026, 0, 5, 23, 59)), "destinne-dados-2026-01-05.json")
})

test("a conta do casal tem nome próprio", () => {
  assert.equal(exportFileName(new Date(2026, 10, 29), true), "destinne-casal-2026-11-29.json")
})
