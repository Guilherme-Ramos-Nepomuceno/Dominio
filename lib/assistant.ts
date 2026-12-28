// Assistente com IA: tipos e lógica pura da tela (testável com node:test).
// As chamadas de rede ficam em lib/assistant-api.ts.

import type { DataDomain } from "./data-events.ts"

export type AiProviderId = "ANTHROPIC" | "OPENAI" | "OPENROUTER" | "GOOGLE"

export interface AssistantProvider {
  id: AiProviderId
  label: string
  keysUrl: string
  allowedModels: string[] | null
  defaultModel: string | null
}

export interface AssistantStatus {
  enabled: boolean
  providers: AssistantProvider[]
  connection: {
    provider: AiProviderId
    model: string
    keyHint: string
    dataConsentAt: string
    updatedAt: string
  } | null
}

export type ActionStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "FAILED"

export interface AssistantAction {
  id: string
  toolName: string
  summary: string
  status: ActionStatus
  error?: string | null
}

export type TurnStop = "end" | "max_rounds" | "refusal" | "max_tokens" | "aborted"

export interface TranscriptItem {
  id: string
  role: "user" | "assistant"
  text: string
  tools?: string[]
  actionIds?: string[]
  stop?: TurnStop
  at: string
}

export interface ConversationSummary {
  id: string
  title: string | null
  provider: AiProviderId
  model: string
  updatedAt: string
}

export interface Conversation extends ConversationSummary {
  transcript: TranscriptItem[]
  actions: AssistantAction[]
  canContinue: boolean
  // Pergunta que o servidor ainda está respondendo (null = nada em andamento).
  pendingMessage?: string | null
}

export type StreamEvent =
  | { type: "conversation"; id: string; title: string | null }
  | { type: "text"; delta: string }
  | { type: "tool"; name: string; label: string; status: "start" | "done" | "error" }
  | { type: "action"; action: AssistantAction }
  | { type: "done"; stop: TurnStop }
  | { type: "error"; code: string; message: string }

// --- SSE -------------------------------------------------------------------

// Lê o corpo do stream em pedaços (que podem cortar um evento no meio) e
// devolve cada `data: {...}` já convertido. Comentários (": ping") e linhas
// vazias são ignorados.
export function createSseParser(onEvent: (event: StreamEvent) => void) {
  let buffer = ""
  return {
    push(chunk: string) {
      buffer += chunk.replace(/\r\n/g, "\n")
      let boundary = buffer.indexOf("\n\n")
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)
        const data = block
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).replace(/^ /, ""))
          .join("\n")
        if (data) {
          try {
            onEvent(JSON.parse(data) as StreamEvent)
          } catch {
            // Evento quebrado: ignora (o próximo chega inteiro).
          }
        }
        boundary = buffer.indexOf("\n\n")
      }
    },
  }
}

// --- Estado da conversa na tela ---------------------------------------------

export interface LiveTurn {
  text: string
  // Consultas em andamento e feitas, na ordem em que começaram.
  tools: Array<{ label: string; status: "start" | "done" | "error" }>
  actionIds: string[]
  error: { code: string; message: string } | null
  stop: TurnStop | null
}

export const EMPTY_TURN: LiveTurn = { text: "", tools: [], actionIds: [], error: null, stop: null }

export function applyStreamEvent(turn: LiveTurn, event: StreamEvent): LiveTurn {
  switch (event.type) {
    case "text":
      return { ...turn, text: turn.text + event.delta }
    case "tool": {
      const index = turn.tools.findIndex((t) => t.label === event.label && t.status === "start")
      if (event.status === "start") {
        if (index >= 0) return turn
        return { ...turn, tools: [...turn.tools, { label: event.label, status: "start" }] }
      }
      if (index < 0) return { ...turn, tools: [...turn.tools, { label: event.label, status: event.status }] }
      const tools = turn.tools.slice()
      tools[index] = { label: event.label, status: event.status }
      return { ...turn, tools }
    }
    case "action":
      return turn.actionIds.includes(event.action.id) ? turn : { ...turn, actionIds: [...turn.actionIds, event.action.id] }
    case "done":
      return { ...turn, stop: event.stop }
    case "error":
      return { ...turn, error: { code: event.code, message: event.message } }
    default:
      return turn
  }
}

export function stopNotice(stop: TurnStop | null | undefined): string | null {
  switch (stop) {
    case "max_rounds":
      return "Parei aqui para não gastar demais da sua chave. Peça para continuar se precisar."
    case "refusal":
      return "O modelo preferiu não responder isso."
    case "max_tokens":
      return "A resposta ficou longa demais e foi cortada."
    case "aborted":
      return "Resposta interrompida."
    default:
      return null
  }
}

// --- Conversa que continua aberta ---------------------------------------------

// O iPhone descarta o app com a tela apagada. Voltando em até meia hora, a tela
// reabre a mesma conversa; depois disso, começa uma nova.
export const RESUME_WINDOW_MS = 30 * 60 * 1000

export function conversationToResume(stored: string | null, now: number): string | null {
  if (!stored) return null
  try {
    const { id, at } = JSON.parse(stored) as { id?: unknown; at?: unknown }
    return typeof id === "string" && typeof at === "number" && now - at <= RESUME_WINDOW_MS ? id : null
  } catch {
    return null
  }
}

// --- Resposta que continua sem a tela -----------------------------------------

// O iPhone derruba a conexão quando a tela apaga ou o app sai da frente, mas o
// servidor termina a resposta e grava. Ao voltar, a tela pergunta como ficou:
//   waiting = ainda respondendo; ready = gravada; lost = não vai chegar.
// `known` é quantas mensagens a tela já tinha antes desta pergunta. Pode estar
// atrasado, então mensagem nova só vale se for a resposta de `question`.
export function recoveryState(
  conversation: Pick<Conversation, "transcript" | "pendingMessage">,
  known: number,
  question: string,
): "waiting" | "ready" | "lost" {
  if (conversation.pendingMessage) return "waiting"
  const asked = conversation.transcript.slice(known).findLast((item) => item.role === "user")
  return asked?.text.trim() === question.trim() ? "ready" : "lost"
}

// --- Ações -----------------------------------------------------------------

// O que recarregar depois que uma proposta é confirmada.
export function domainsForAction(toolName: string): DataDomain[] {
  switch (toolName) {
    case "criar_lancamento":
    case "classificar_lancamentos":
      return ["transactions"]
    case "criar_regra_de_categoria":
      return ["rules"]
    case "criar_objetivo":
      return ["goals"]
    default:
      return ["transactions"]
  }
}

// --- Chave -----------------------------------------------------------------

// Formato esperado de cada chave, só para avisar cedo (o provedor confere).
const KEY_PREFIX: Partial<Record<AiProviderId, RegExp>> = {
  ANTHROPIC: /^sk-ant-/,
  OPENAI: /^sk-/,
  OPENROUTER: /^sk-or-/,
}

export function normalizeApiKey(value: string): string {
  return value.trim().replace(/^["'`]+|["'`]+$/g, "").trim()
}

export function checkApiKey(provider: AiProviderId, raw: string): string | null {
  const key = normalizeApiKey(raw)
  if (!key) return null
  if (/\s/.test(key)) return "Tem espaço no meio — copie a chave de novo."
  if (key.length < 20) return "Parece incompleta — copie a chave inteira."
  const prefix = KEY_PREFIX[provider]
  // Chave da OpenAI também começa com "sk-": a do Claude e a do OpenRouter não valem lá.
  const otherProvider = provider === "OPENAI" && /^sk-(ant|or)-/.test(key)
  if ((prefix && !prefix.test(key)) || otherProvider) {
    const example = provider === "ANTHROPIC" ? "sk-ant-" : provider === "OPENROUTER" ? "sk-or-" : "sk-"
    return `Essa chave não parece ser desse provedor (costuma começar com ${example}).`
  }
  return null
}

// --- Texto da resposta -------------------------------------------------------

// Markdown mínimo das respostas (parágrafos, listas, títulos, tabelas e
// **negrito**). Sem HTML: a tela monta os elementos e o React escapa o texto.
export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; header: string[]; rows: string[][] }

const TABLE_DIVIDER = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim())
}

export function parseBlocks(text: string): Block[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  const blocks: Block[] = []
  let paragraph: string[] = []

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join("\n") })
    paragraph = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      flush()
      continue
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(trimmed)
    if (heading) {
      flush()
      blocks.push({ type: "h", text: heading[1] })
      continue
    }
    if (trimmed.startsWith("|") && i + 1 < lines.length && TABLE_DIVIDER.test(lines[i + 1].trim())) {
      flush()
      const header = splitRow(trimmed)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]))
        i++
      }
      i--
      blocks.push({ type: "table", header, rows })
      continue
    }
    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed)
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed)
    if (bullet || numbered) {
      flush()
      const type = bullet ? "ul" : "ol"
      const item = (bullet ?? numbered)![1]
      const last = blocks[blocks.length - 1]
      if (last && last.type === type) last.items.push(item)
      else blocks.push({ type, items: [item] })
      continue
    }
    paragraph.push(trimmed)
  }
  flush()
  return blocks
}

// "Gastei **R$ 50** no mercado" → trechos com e sem negrito.
export function splitBold(text: string): Array<{ text: string; bold: boolean }> {
  const parts: Array<{ text: string; bold: boolean }> = []
  const re = /\*\*(.+?)\*\*/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(text))) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), bold: false })
    parts.push({ text: match[1], bold: true })
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last), bold: false })
  return parts
}

export const STARTER_PROMPTS = [
  "Como estou esse mês?",
  "Onde mais gastei nos últimos 3 meses?",
  "Estou dentro do plano?",
  "Me ajuda a classificar o que está sem categoria",
]
