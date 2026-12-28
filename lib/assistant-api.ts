// Chamadas do assistente com IA (ver destinne-api: /assistant/*).

import { API_URL, ApiError, authHeaders, fetchApi } from "./api"
import {
  createSseParser,
  type AiProviderId,
  type AssistantAction,
  type AssistantStatus,
  type Conversation,
  type ConversationSummary,
  type StreamEvent,
} from "./assistant"

export function getAssistantStatus(): Promise<AssistantStatus> {
  return fetchApi("/assistant/connection")
}

// Confere a chave no provedor e traz os modelos que ela alcança. Sem chave,
// usa a já salva (só para trocar de modelo).
export async function listAssistantModels(provider: AiProviderId, apiKey?: string): Promise<string[]> {
  const raw = await fetchApi("/assistant/models", { method: "POST", body: JSON.stringify({ provider, ...(apiKey ? { apiKey } : {}) }) })
  return raw?.models ?? []
}

export function saveAssistantConnection(data: { provider: AiProviderId; model: string; apiKey?: string }): Promise<AssistantStatus> {
  return fetchApi("/assistant/connection", { method: "PUT", body: JSON.stringify({ ...data, consent: true }) })
}

export async function deleteAssistantConnection(): Promise<void> {
  await fetchApi("/assistant/connection", { method: "DELETE" })
}

export function listConversations(): Promise<ConversationSummary[]> {
  return fetchApi("/assistant/conversations")
}

export function getConversation(id: string): Promise<Conversation> {
  return fetchApi(`/assistant/conversations/${id}`)
}

export async function deleteConversation(id: string): Promise<void> {
  await fetchApi(`/assistant/conversations/${id}`, { method: "DELETE" })
}

// Interrompe a resposta em andamento (só fechar a conexão não interrompe).
export async function stopConversation(id: string): Promise<void> {
  await fetchApi(`/assistant/conversations/${id}/stop`, { method: "POST" })
}

export function confirmAssistantAction(id: string): Promise<AssistantAction> {
  return fetchApi(`/assistant/actions/${id}/confirm`, { method: "POST" })
}

export function rejectAssistantAction(id: string): Promise<AssistantAction> {
  return fetchApi(`/assistant/actions/${id}/reject`, { method: "POST" })
}

// O servidor manda um sinal a cada 15 s. Bem mais que isso em silêncio é
// conexão morta: no iPhone ela às vezes não dá erro ao voltar, só trava.
const SILENCE_MS = 40_000

// A conexão caiu com a resposta em andamento (ela continua no servidor).
export class ChatConnectionLostError extends Error {
  constructor() {
    super("A conexão caiu no meio da resposta.")
    this.name = "ChatConnectionLostError"
  }
}

// Manda uma mensagem e entrega os eventos da resposta conforme chegam.
// Erros antes do stream (sem chave, conversa ocupada...) viram ApiError; sem
// conexão, ou com ela caindo no meio, ChatConnectionLostError.
export async function streamChat(
  data: { conversationId?: string; message: string },
  onEvent: (event: StreamEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const headers = authHeaders({ "Content-Type": "application/json", Accept: "text/event-stream" })
  const response = await fetch(`${API_URL}/assistant/chat`, { method: "POST", headers, body: JSON.stringify(data), signal }).catch((error) => {
    throw signal.aborted ? error : new ChatConnectionLostError()
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const issue = Array.isArray(body?.issues) ? body.issues.find((i: { message?: unknown }) => typeof i?.message === "string") : null
    throw new ApiError(response.status, issue?.message || body?.error || "Não foi possível falar com o assistente.")
  }
  if (!response.body) throw new ApiError(500, "Resposta vazia do assistente.")

  // Sem "done" nem "error", o stream acabou antes da resposta.
  let finished = false
  const parser = createSseParser((event) => {
    if (event.type === "done" || event.type === "error") finished = true
    onEvent(event)
  })
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let silence: ReturnType<typeof setTimeout> | undefined
  try {
    while (true) {
      const dead = new Promise<never>((_, reject) => {
        silence = setTimeout(() => reject(new ChatConnectionLostError()), SILENCE_MS)
      })
      const { value, done } = await Promise.race([reader.read(), dead])
      clearTimeout(silence)
      if (done) break
      parser.push(decoder.decode(value, { stream: true }))
    }
  } catch (error) {
    if (signal.aborted) throw error
    // Depois do "done" só falta o título da conversa: a resposta já chegou.
    if (!finished) throw new ChatConnectionLostError()
  } finally {
    clearTimeout(silence)
    void reader.cancel().catch(() => {})
  }
  if (!finished) throw new ChatConnectionLostError()
}
