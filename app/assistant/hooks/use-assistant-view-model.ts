"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError } from "@/lib/api"
import { accountScope } from "@/lib/query-client"
import { notifyDataChanged } from "@/lib/data-events"
import { useAccount } from "@/components/account/account-context"
import { useIsDemo } from "@/hooks/use-is-demo"
import { toast } from "@/hooks/use-toast"
import {
  EMPTY_TURN,
  applyStreamEvent,
  conversationToResume,
  domainsForAction,
  recoveryState,
  type AssistantAction,
  type Conversation,
  type LiveTurn,
  type TranscriptItem,
} from "@/lib/assistant"
import {
  ChatConnectionLostError,
  confirmAssistantAction,
  deleteConversation,
  getAssistantStatus,
  getConversation,
  listConversations,
  rejectAssistantAction,
  stopConversation,
  streamChat,
} from "@/lib/assistant-api"

const ANSWER_LOST = "A resposta não chegou. Mande a pergunta de novo."
const NOT_SENT = "Sem conexão com o assistente. Confira a internet e mande de novo."
const NOT_REOPENED = "Não foi possível reabrir a última conversa. Ela continua na lista de conversas."
const RECOVER_EVERY_MS = 2_000
// 5 minutos com a tela aberta: mais que isso, a resposta não vem.
const RECOVER_TRIES = 150
// No iPhone a leitura às vezes trava em vez de falhar: desiste e tenta de novo.
const READ_TIMEOUT_MS = 10_000
const RESUME_TRIES = 3

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function readConversation(id: string): Promise<Conversation> {
  return Promise.race([
    getConversation(id),
    wait(READ_TIMEOUT_MS).then(() => {
      throw new Error("tempo esgotado")
    }),
  ])
}

// Reabrindo sozinha, a rede do celular pode ainda estar voltando.
async function readToResume(id: string, signal: AbortSignal): Promise<Conversation> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await readConversation(id)
    } catch (error) {
      if (error instanceof ApiError || signal.aborted || attempt === RESUME_TRIES) throw error
      await wait(RECOVER_EVERY_MS)
    }
  }
}

// Última conversa aberta em cada conta, para reabrir o app nela.
const lastKey = (scope: string) => `dominio:assistant-last:${scope}`

function rememberConversation(scope: string, id: string | null) {
  try {
    if (id) localStorage.setItem(lastKey(scope), JSON.stringify({ id, at: Date.now() }))
    else localStorage.removeItem(lastKey(scope))
  } catch {
    // Aba privada: só não lembra na próxima visita.
  }
}

function lastConversation(scope: string): string | null {
  try {
    return conversationToResume(localStorage.getItem(lastKey(scope)), Date.now())
  } catch {
    return null
  }
}

// Pergunta ao servidor até a resposta em andamento terminar. null = perdida;
// "gone" = o servidor nem guardou a conversa (a primeira resposta falhou).
// Falha de rede só espera a próxima volta (o celular ainda está reconectando).
async function waitForAnswer(id: string, known: number, question: string, signal: AbortSignal): Promise<Conversation | "gone" | null> {
  for (let attempt = 0; attempt < RECOVER_TRIES && !signal.aborted; attempt++) {
    try {
      const conversation = await readConversation(id)
      const state = recoveryState(conversation, known, question)
      if (state === "ready") return conversation
      if (state === "lost") return null
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return "gone"
      if (error instanceof ApiError && error.status < 500) return null
    }
    await wait(RECOVER_EVERY_MS)
  }
  return null
}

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
  // A conversa aberta e o "Parar", lidos de dentro de uma resposta em andamento.
  const conversationRef = useRef<string | null>(null)
  const stopRequestedRef = useRef(false)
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
  useEffect(
    () => () => {
      abortRef.current?.abort()
      if (conversationRef.current) rememberConversation(scope, conversationRef.current)
      conversationRef.current = null
    },
    [scope],
  )

  // O prazo para reabrir conta de quando a tela saiu da frente.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && conversationRef.current) rememberConversation(scope, conversationRef.current)
    }
    document.addEventListener("visibilitychange", onHide)
    return () => document.removeEventListener("visibilitychange", onHide)
  }, [scope])

  const refreshList = useCallback(() => queryClient.invalidateQueries({ queryKey: ["assistant", scope, "conversations"] }), [queryClient, scope])

  const showConversation = useCallback((conversation: Conversation) => {
    setItems(conversation.transcript)
    setActions(Object.fromEntries(conversation.actions.map((a) => [a.id, a])))
    setCanContinue(conversation.canContinue)
  }, [])

  // Espera a resposta que o servidor está terminando sem esta tela e mostra o
  // que foi gravado. `known`: quantas mensagens a conversa tinha antes dela.
  const recover = useCallback(
    async (id: string, known: number, question: string, signal: AbortSignal) => {
      const conversation = await waitForAnswer(id, known, question, signal)
      if (signal.aborted) return
      setLive(null)
      if (conversation && conversation !== "gone") {
        showConversation(conversation)
        setPendingText(null)
      } else {
        if (conversation === "gone") {
          setConversationId(null)
          conversationRef.current = null
          rememberConversation(scope, null)
        }
        // A pergunta fica na tela, para copiar ou mandar de novo.
        setSendError(ANSWER_LOST)
      }
      refreshList()
    },
    [refreshList, scope, showConversation],
  )

  const openConversation = useCallback(
    // `resuming`: a tela reabrindo sozinha na última conversa.
    async (id: string | null, resuming = false) => {
      abortRef.current?.abort()
      setLive(null)
      setPendingText(null)
      setSendError(null)
      setConversationId(id)
      conversationRef.current = id
      rememberConversation(scope, id)
      if (!id) {
        setItems([])
        setActions({})
        setCanContinue(true)
        setLoadingConversation(false)
        return
      }
      const controller = new AbortController()
      abortRef.current = controller
      setLoadingConversation(true)
      try {
        const conversation = resuming ? await readToResume(id, controller.signal) : await getConversation(id)
        if (controller.signal.aborted) return
        showConversation(conversation)
        setLoadingConversation(false)
        if (conversation.pendingMessage) {
          setPendingText(conversation.pendingMessage)
          setLive(EMPTY_TURN)
          await recover(id, conversation.transcript.length, conversation.pendingMessage, controller.signal)
        }
      } catch (error) {
        if (controller.signal.aborted) return
        // Não deu para reabrir: a tela fica em uma conversa nova, para a próxima
        // pergunta não cair na antiga. Apagada em outro aparelho, nem avisa.
        if (resuming) {
          setConversationId(null)
          conversationRef.current = null
          if (error instanceof ApiError && error.status === 404) rememberConversation(scope, null)
          else setSendError(NOT_REOPENED)
          return
        }
        setSendError(error instanceof ApiError ? error.message : "Não foi possível abrir a conversa. Confira a internet e tente de novo.")
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
          setLoadingConversation(false)
        }
      }
    },
    [recover, scope, showConversation],
  )

  // Reabre a última conversa se a tela ficou pouco tempo fechada.
  const canChat = configured && !isReadOnly
  useEffect(() => {
    if (!canChat) return
    const timer = setTimeout(() => {
      const last = conversationRef.current ? null : lastConversation(scope)
      if (last) void openConversation(last, true)
    }, 0)
    return () => clearTimeout(timer)
  }, [canChat, scope, openConversation])

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim()
      if (!message || streaming) return
      setSendError(null)
      setPendingText(message)
      setLive(EMPTY_TURN)

      // Abortar aqui é sair desta conversa; "Parar" é um pedido ao servidor.
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      const { signal } = controller
      stopRequestedRef.current = false
      let currentId = conversationId
      // Com erro, a resposta não foi gravada: a mensagem e o aviso ficam na tela.
      let failed = false

      try {
        await streamChat(
          { conversationId: conversationId ?? undefined, message },
          (event) => {
            if (signal.aborted) return
            if (event.type === "conversation") {
              currentId = event.id
              setConversationId(event.id)
              conversationRef.current = event.id
              rememberConversation(scope, event.id)
              // Apertou "Parar" antes de a conversa ter id.
              if (stopRequestedRef.current) void stopConversation(event.id).catch(() => {})
              return
            }
            if (event.type === "error") failed = true
            if (event.type === "action") setActions((prev) => ({ ...prev, [event.action.id]: event.action }))
            setLive((turn) => (turn ? applyStreamEvent(turn, event) : turn))
          },
          signal,
        )

        // Primeira mensagem de uma conversa nova falhou: o servidor não guarda
        // a conversa vazia, então a tela volta para "conversa nova".
        if (failed && !conversationId) {
          setConversationId(null)
          conversationRef.current = null
          rememberConversation(scope, null)
          return
        }

        // A versão do servidor é a que vale (ids, ações, o que foi gravado).
        if (currentId) {
          try {
            const conversation = await getConversation(currentId)
            if (signal.aborted) return
            showConversation(conversation)
            if (!failed) {
              setLive(null)
              setPendingText(null)
            }
          } catch {
            // Fica com o que chegou pelo stream.
          }
          refreshList()
        }
      } catch (error) {
        if (signal.aborted) return
        if (error instanceof ChatConnectionLostError && currentId) {
          await recover(currentId, items.length, message, signal)
          return
        }
        setLive(null)
        if (error instanceof ApiError) {
          setPendingText(null)
          setSendError(error.message)
        } else {
          // Não dá para saber se a pergunta chegou: ela fica na tela, e a lista
          // mostra a conversa se o servidor a criou.
          setSendError(NOT_SENT)
          refreshList()
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null
      }
    },
    [conversationId, items.length, streaming, recover, refreshList, scope, showConversation],
  )

  // O servidor fecha a resposta com o que já tinha, e ela chega pelo caminho
  // normal (stream ou espera).
  const stop = useCallback(() => {
    stopRequestedRef.current = true
    const id = conversationRef.current
    if (id) void stopConversation(id).catch(() => {})
  }, [])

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
      try {
        await deleteConversation(id)
      } catch (error) {
        // 409: ainda está respondendo.
        toast({
          title: "A conversa não foi apagada",
          description: error instanceof ApiError ? error.message : "Confira a internet e tente de novo.",
          variant: "destructive",
        })
        return
      }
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
    openConversation: (id: string | null) => openConversation(id),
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
