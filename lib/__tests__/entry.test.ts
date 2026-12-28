import { test } from "node:test"
import assert from "node:assert/strict"
import { APP_HOME, opensAppFromRoot, ROOT_ENTRY_SCRIPT, USER_SESSION_KEY } from "../entry.ts"

// Roda o script da página pública com um navegador de mentira.
function runScript(stored: string | null) {
  const visited: string[] = []
  const styles: unknown[] = []
  const localStorage = { getItem: (key: string) => (key === USER_SESSION_KEY ? stored : null) }
  const document = { createElement: () => ({ textContent: "" }), head: { appendChild: (el: unknown) => styles.push(el) } }
  const location = { replace: (url: string) => visited.push(url) }
  new Function("localStorage", "document", "location", ROOT_ENTRY_SCRIPT)(localStorage, document, location)
  return { visited, hidden: styles.length > 0 }
}

const cases: [string, { id: string; isDemo?: boolean } | null, boolean][] = [
  ["logado abre o app", { id: "1" }, true],
  ["logado com isDemo falso abre o app", { id: "1", isDemo: false }, true],
  ["demo fica na página pública", { id: "1", isDemo: true }, false],
  ["visitante fica na página pública", null, false],
]

for (const [name, user, opens] of cases) {
  test(`entrada pela raiz: ${name}`, () => {
    assert.equal(opensAppFromRoot(user), opens)
    // O script antes da pintura segue a mesma regra do AuthGuard.
    assert.deepEqual(runScript(user && JSON.stringify(user)), { visited: opens ? [APP_HOME] : [], hidden: opens })
  })
}

test("entrada pela raiz: sessão corrompida não quebra a página pública", () => {
  assert.deepEqual(runScript("{quebrado"), { visited: [], hidden: false })
})
