"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { accountScope } from "@/lib/query-client"
import { notifyDataChanged } from "@/lib/data-events"
import { useAccount } from "@/components/account/account-context"
import { useIsDemo } from "@/hooks/use-is-demo"
import {
  EMPTY_TURN,
  applyStreamEvent,
  domainsForAction,
  type AssistantAction,
  type LiveTurn,
  type TranscriptItem,
} from "@/lib/assistant"
import {
  confirmAssistantAction,
  deleteConversation,
  getAssistantStatus,
  getConversation,
  listConversations,
  rejectAssistantAction,
  streamChat,
} from "@/lib/assistant-api"

// Tela do assistente: configuração da chave, lista de conversas e a conversa
// aberta (com a resposta chegando em stream e as propostas para confirmar).
export function useAssistantViewModel() {
  const queryClient = useQueryClient()
  const { selection, isReadOnly } = useAccount()
  const isDemo = useIsDemo()
  const scope = accountScope()

  const statusQuery = useQuery({ queryKey: ["assistant", scope, "status"], queryFn: getAssistantStatus, enabled: !isDemo })
  const configured = !!statusQuery.data?.connection
  const conversationsQuery = useQuery({
    queryKey: ["assistant", scope, "conversations"],
    queryFn: listConversations,
    enabled: configured && !isReadOnly,
  })

  const [conversationId, setConversationId] = useState<string | null>(null)
  const [items, setItems] = useState<TranscriptItem[]>([])
  const [actions, setActions] = useState<Record<string, AssistantAction>>({})
  const [canContinue, setCanContinue] = useState(true)
  const [loadingConversation, setLoadingConversation] = useState(false)
  const [live, setLive] = useState<LiveTurn | null>(null)
  const [pendingText, setPendingText] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)
  const [busyActionId, setBusyActionId] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const streaming = live !== null && live.stop === null && live.error === null

  // Trocou de conta (pessoal ↔ casal): as conversas são outras. O estado é
  // ajustado durante o render (padrão do React para "resetar ao mudar uma
  // prop"); a resposta em andamento é cortada no efeito.
  const [stateScope, setStateScope] = useState(scope)
  if (stateScope !== scope) {
    setStateScope(scope)
    setConversationId(null)
    setItems([])
    setActions({})
    setLive(null)
    setPendingText(null)
    setSendError(null)
    setCanContinue(true)
  }
  useEffect(() => () => abortRef.current?.abort(), [scope])

  const refreshList = useCallback(() => queryClient.invalidateQueries({ queryKey: ["assistant", scope, "conversations"] }), [queryClient, scope])

  const openConversation = useCallback(async (id: string | null) => {
    abortRef.current?.abort()
    setLive(null)
    setPendingText(null)
    setSendError(null)
    setConversationId(id)
    if (!id) {
      setItems([])
      setActions({})
      setCanContinue(true)
      return
    }
    setLoadingConversation(true)
    try {
      const conversation = await getConversation(id)
      setItems(conversation.transcript)
      setActions(Object.fromEntries(conversation.actions.map((a) => [a.id, a])))
      setCanContinue(conversation.canContinue)
    } catch (error) {
      setSendError(error instanceof Error ? error.message : "Não foi possível abrir a conversa.")
    } finally {
      setLoadingConversation(false)
    }
  }, [])

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim()
      if (!message || streaming) return
      setSendError(null)
      setPendingText(message)
      setLive(EMPTY_TURN)

      const controller = new AbortController()
      abortRef.current = controller
      let currentId = conversationId
      // Com erro, a resposta não foi gravada: a mensagem e o aviso ficam na tela.
      let failed = false

      try {
        await streamChat(
          { conversationId: conversationId ?? undefined, message },
          (event) => {
            if (event.type === "conversation") {
              currentId = event.id
              setConversationId(event.id)
              return
            }
            if (event.type === "error") failed = true
            if (event.type === "action") setActions((prev) => ({ ...prev, [event.action.id]: event.action }))
            setLive((turn) => (turn ? applyStreamEvent(turn, event) : turn))
          },
          controller.signal,
        )
      } catch (error) {
        if (controller.signal.aborted) {
          // Parou de propósito: o servidor grava o que já estava consistente.
        } else {
          setLive(null)
          setPendingText(null)
          setSendError(error instanceof Error ? error.message : "Não foi possível falar com o assistente.")
          return
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null
      }

      // Primeira mensagem de uma conversa nova falhou: o servidor não guarda
      // a conversa vazia, então a tela volta para "conversa nova".
      if (failed && !conversationId) {
        setConversationId(null)
        return
      }

      // A versão do servidor é a que vale (ids, ações, o que foi gravado).
      if (currentId) {
        try {
          const conversation = await getConversation(currentId)
          setItems(conversation.transcript)
          setActions(Object.fromEntries(conversation.actions.map((a) => [a.id, a])))
          setCanContinue(conversation.canContinue)
          if (!failed) {
            setLive(null)
            setPendingText(null)
          }
        } catch {
          // Fica com o que chegou pelo stream.
        }
        refreshList()
      }
    },
    [conversationId, streaming, refreshList],
  )

  const stop = useCallback(() => abortRef.current?.abort(), [])

  const resolveAction = useCallback(async (id: string, confirm: boolean) => {
    setBusyActionId(id)
    try {
      const action = confirm ? await confirmAssistantAction(id) : await rejectAssistantAction(id)
      setActions((prev) => ({ ...prev, [id]: action }))
      if (action.status === "CONFIRMED") notifyDataChanged(...domainsForAction(action.toolName))
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível concluir."
      setActions((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], status: "FAILED", error: message } } : prev))
    } finally {
      setBusyActionId(null)
    }
  }, [])

  const removeConversation = useCallback(
    async (id: string) => {
      await deleteConversation(id)
      if (id === conversationId) await openConversation(null)
      refreshList()
    },
    [conversationId, openConversation, refreshList],
  )

  const refreshStatus = useCallback(() => queryClient.invalidateQueries({ queryKey: ["assistant", scope, "status"] }), [queryClient, scope])

  return {
    isDemo,
    isReadOnly,
    isCoupleAccount: selection.type === "couple",
    status: statusQuery.data,
    statusLoading: statusQuery.isPending && !isDemo,
    configured,
    refreshStatus,
    conversations: conversationsQuery.data ?? [],
    conversationId,
    openConversation,
    removeConversation,
    items,
    actions,
    canContinue,
    loadingConversation,
    live,
    pendingText,
    streaming,
    sendError,
    send,
    stop,
    busyActionId,
    confirmAction: (id: string) => resolveAction(id, true),
    rejectAction: (id: string) => resolveAction(id, false),
  }
}

export type AssistantViewModel = ReturnType<typeof useAssistantViewModel>
