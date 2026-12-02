// Chamadas do assistente com IA (ver dominio-api: /assistant/*).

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

export function confirmAssistantAction(id: string): Promise<AssistantAction> {
  return fetchApi(`/assistant/actions/${id}/confirm`, { method: "POST" })
}

export function rejectAssistantAction(id: string): Promise<AssistantAction> {
  return fetchApi(`/assistant/actions/${id}/reject`, { method: "POST" })
}

// Manda uma mensagem e entrega os eventos da resposta conforme chegam.
// Erros antes do stream (sem chave, conversa ocupada...) viram ApiError.
export async function streamChat(
  data: { conversationId?: string; message: string },
  onEvent: (event: StreamEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const headers = authHeaders({ "Content-Type": "application/json", Accept: "text/event-stream" })
  const response = await fetch(`${API_URL}/assistant/chat`, { method: "POST", headers, body: JSON.stringify(data), signal })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const issue = Array.isArray(body?.issues) ? body.issues.find((i: { message?: unknown }) => typeof i?.message === "string") : null
    throw new ApiError(response.status, issue?.message || body?.error || "Não foi possível falar com o assistente.")
  }
  if (!response.body) throw new ApiError(500, "Resposta vazia do assistente.")

  const parser = createSseParser(onEvent)
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      if (value) parser.push(value)
    }
  } finally {
    reader.releaseLock()
  }
}
