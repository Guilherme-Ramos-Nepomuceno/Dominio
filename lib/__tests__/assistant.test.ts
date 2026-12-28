import { test } from "node:test"
import assert from "node:assert/strict"
import {
  EMPTY_TURN,
  applyStreamEvent,
  RESUME_WINDOW_MS,
  checkApiKey,
  conversationToResume,
  createSseParser,
  domainsForAction,
  normalizeApiKey,
  parseBlocks,
  recoveryState,
  splitBold,
  stopNotice,
  type StreamEvent,
} from "../assistant.ts"

test("SSE: junta evento cortado entre pedaços e ignora ping", () => {
  const events: StreamEvent[] = []
  const parser = createSseParser((e) => events.push(e))
  parser.push('data: {"type":"text","del')
  parser.push('ta":"Oi"}\n\n: ping\n\n')
  parser.push('data: {"type":"done","stop":"end"}\r\n\r\n')
  assert.deepEqual(events, [
    { type: "text", delta: "Oi" },
    { type: "done", stop: "end" },
  ])
})

test("SSE: evento quebrado não derruba os seguintes", () => {
  const events: StreamEvent[] = []
  const parser = createSseParser((e) => events.push(e))
  parser.push('data: {quebrado\n\ndata: {"type":"text","delta":"x"}\n\n')
  assert.deepEqual(events, [{ type: "text", delta: "x" }])
})

test("turno ao vivo: texto, consultas e ações", () => {
  let turn = EMPTY_TURN
  turn = applyStreamEvent(turn, { type: "tool", name: "a", label: "Procurando lançamentos", status: "start" })
  turn = applyStreamEvent(turn, { type: "text", delta: "Você " })
  turn = applyStreamEvent(turn, { type: "tool", name: "a", label: "Procurando lançamentos", status: "done" })
  turn = applyStreamEvent(turn, { type: "tool", name: "a", label: "Procurando lançamentos", status: "start" })
  turn = applyStreamEvent(turn, { type: "text", delta: "gastou" })
  turn = applyStreamEvent(turn, { type: "action", action: { id: "a1", toolName: "criar_lancamento", summary: "x", status: "PENDING" } })
  turn = applyStreamEvent(turn, { type: "action", action: { id: "a1", toolName: "criar_lancamento", summary: "x", status: "PENDING" } })
  turn = applyStreamEvent(turn, { type: "done", stop: "end" })
  assert.equal(turn.text, "Você gastou")
  assert.deepEqual(turn.tools, [
    { label: "Procurando lançamentos", status: "done" },
    { label: "Procurando lançamentos", status: "start" },
  ])
  assert.deepEqual(turn.actionIds, ["a1"])
  assert.equal(turn.stop, "end")
  assert.equal(EMPTY_TURN.text, "")
})

test("turno ao vivo: erro fica guardado", () => {
  const turn = applyStreamEvent(EMPTY_TURN, { type: "error", code: "INVALID_KEY", message: "Chave recusada" })
  assert.deepEqual(turn.error, { code: "INVALID_KEY", message: "Chave recusada" })
})

test("resposta sem a tela: espera, mostra a gravada ou avisa que se perdeu", () => {
  const item = { id: "x", role: "user" as const, text: "oi", at: "2026-12-28T12:00:00.000Z" }
  assert.equal(recoveryState({ transcript: [item, item], pendingMessage: "e agora?" }, 2, "e agora?"), "waiting")
  const asked = { ...item, text: "e agora?" }
  const answer = { ...item, role: "assistant" as const }
  assert.equal(recoveryState({ transcript: [item, item, asked, answer], pendingMessage: null }, 2, "e agora? "), "ready")
  assert.equal(recoveryState({ transcript: [item, item], pendingMessage: null }, 2, "e agora?"), "lost")
  // A tela estava atrasada: o que há de novo é de outra pergunta.
  assert.equal(recoveryState({ transcript: [{ ...asked, text: "antes" }, answer], pendingMessage: null }, 0, "e agora?"), "lost")
})

test("reabrir o app: volta à conversa em até meia hora", () => {
  const stored = JSON.stringify({ id: "c1", at: 1_000 })
  assert.equal(conversationToResume(stored, 1_000 + RESUME_WINDOW_MS), "c1")
  assert.equal(conversationToResume(stored, 1_001 + RESUME_WINDOW_MS), null)
  assert.equal(conversationToResume(null, 0), null)
  assert.equal(conversationToResume("{quebrado", 0), null)
})

test("aviso de parada só quando não terminou normal", () => {
  assert.equal(stopNotice("end"), null)
  assert.equal(stopNotice(null), null)
  assert.match(stopNotice("max_rounds") ?? "", /continuar/)
})

test("ação confirmada recarrega o domínio certo", () => {
  assert.deepEqual(domainsForAction("criar_lancamento"), ["transactions"])
  assert.deepEqual(domainsForAction("criar_regra_de_categoria"), ["rules"])
  assert.deepEqual(domainsForAction("criar_objetivo"), ["goals"])
})

test("chave: limpa aspas e avisa formato de outro provedor", () => {
  assert.equal(normalizeApiKey(` "sk-ant-abc" `), "sk-ant-abc")
  assert.equal(checkApiKey("ANTHROPIC", ""), null)
  assert.equal(checkApiKey("ANTHROPIC", "sk-ant-api03-abcdefghijklmnopqrstuvwxyz"), null)
  assert.match(checkApiKey("ANTHROPIC", "sk-proj-abcdefghijklmnopqrstuvwxyz") ?? "", /sk-ant-/)
  assert.match(checkApiKey("OPENAI", "sk-ant-api03-abcdefghijklmnopqrstuvwxyz") ?? "", /não parece ser desse provedor/)
  assert.match(checkApiKey("OPENAI", "sk-or-v1-abcdefghijklmnopqrstuvwxyz") ?? "", /não parece ser desse provedor/)
  assert.equal(checkApiKey("OPENAI", "sk-proj-abcdefghijklmnopqrstuvwxyz"), null)
  assert.match(checkApiKey("OPENAI", "sk-abc def ghijklmnopqrstuvwxyz") ?? "", /espaço/)
  assert.match(checkApiKey("GOOGLE", "AIza123") ?? "", /incompleta/)
  assert.equal(checkApiKey("GOOGLE", "AIzaSyD-abcdefghijklmnopqrstuvwx"), null)
})

test("markdown mínimo: parágrafos, listas, título e tabela", () => {
  const blocks = parseBlocks(
    [
      "## Resumo",
      "Você gastou **R$ 1.200** em novembro.",
      "Mais do que outubro.",
      "",
      "- Mercado: R$ 600",
      "- Lazer: R$ 300",
      "1. Corte delivery",
      "2) Revise assinaturas",
      "",
      "| Categoria | Total |",
      "|---|---:|",
      "| Mercado | R$ 600 |",
      "| Lazer | R$ 300 |",
      "Fim.",
    ].join("\n"),
  )
  assert.deepEqual(blocks, [
    { type: "h", text: "Resumo" },
    { type: "p", text: "Você gastou **R$ 1.200** em novembro.\nMais do que outubro." },
    { type: "ul", items: ["Mercado: R$ 600", "Lazer: R$ 300"] },
    { type: "ol", items: ["Corte delivery", "Revise assinaturas"] },
    { type: "table", header: ["Categoria", "Total"], rows: [["Mercado", "R$ 600"], ["Lazer", "R$ 300"]] },
    { type: "p", text: "Fim." },
  ])
})

test("negrito vira trechos", () => {
  assert.deepEqual(splitBold("Gastei **R$ 50** no **mercado**."), [
    { text: "Gastei ", bold: false },
    { text: "R$ 50", bold: true },
    { text: " no ", bold: false },
    { text: "mercado", bold: true },
    { text: ".", bold: false },
  ])
  assert.deepEqual(splitBold("sem negrito"), [{ text: "sem negrito", bold: false }])
})
