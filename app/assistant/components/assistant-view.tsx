"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowUp,
  ChatCircleDots,
  ChatsCircle,
  CheckCircle,
  CircleNotch,
  GearSix,
  NotePencil,
  SidebarSimple,
  Stop,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react"
import { AppLayout } from "@/components/layout/app-layout"
import { PageHeader } from "@/components/ui/page-header"
import { Skeleton } from "@/components/ui/skeleton"
import { FormSheet } from "@/components/ui/form-sheet"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { SectionTitle } from "@/app/plan/components/plan-ui"
import { cn } from "@/lib/utils"
import { STARTER_PROMPTS, stopNotice, type AssistantAction, type LiveTurn, type TranscriptItem } from "@/lib/assistant"
import { useAssistantViewModel, type AssistantViewModel } from "../hooks/use-assistant-view-model"
import { useAssistantSetup } from "../hooks/use-assistant-setup"
import { useConversationPanel, useFillViewport } from "../hooks/use-chat-layout"
import { SetupForm } from "./setup-form"
import { MessageText } from "./message-text"
import { ActionCard } from "./action-card"

export function AssistantView() {
  const vm = useAssistantViewModel()
  const [settingsOpen, setSettingsOpen] = useState(false)
  // No chat, o celular troca o cabeçalho grande pela barra da conversa.
  const chatMode = !vm.isDemo && !vm.isReadOnly && !vm.statusLoading && !!vm.status?.enabled && vm.configured

  return (
    <AppLayout>
      <PageHeader
        back="/all-menus"
        title="Assistente"
        subtitle="Converse sobre o seu dinheiro com a IA que você já paga"
        className={cn("mb-6 md:mb-5", chatMode && "hidden md:flex")}
        action={
          vm.configured ? (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Configurar o assistente"
              className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <GearSix size={20} />
            </button>
          ) : undefined
        }
      />

      <AssistantBody vm={vm} onOpenSettings={() => setSettingsOpen(true)} />

      {settingsOpen && vm.status && (
        <SettingsSheet
          vm={vm}
          onClose={() => setSettingsOpen(false)}
          onSaved={() => {
            setSettingsOpen(false)
            void vm.refreshStatus()
          }}
        />
      )}
    </AppLayout>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">{children}</div>
}

function AssistantBody({ vm, onOpenSettings }: { vm: AssistantViewModel; onOpenSettings: () => void }) {
  if (vm.isDemo) {
    return (
      <Notice>
        O assistente usa a chave de API da sua própria IA, então ele fica desligado no demo.{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Crie sua conta
        </Link>{" "}
        para usar.
      </Notice>
    )
  }
  if (vm.isReadOnly) {
    return <Notice>Você está vendo a conta de outra pessoa. Volte para a sua conta (ou a do casal) para conversar com o assistente.</Notice>
  }
  if (vm.statusLoading) {
    return (
      <div className="mx-auto max-w-xl space-y-3" aria-busy>
        <Skeleton className="h-6 w-48 rounded-full" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    )
  }
  if (!vm.status?.enabled) {
    return <Notice>O assistente ainda não está disponível. Assim que for liberado, você poderá ligá-lo aqui.</Notice>
  }
  if (!vm.configured) return <FirstSetup vm={vm} />
  return <Chat vm={vm} onOpenSettings={onOpenSettings} />
}

function FirstSetup({ vm }: { vm: AssistantViewModel }) {
  const setup = useAssistantSetup(vm.status, () => void vm.refreshStatus())

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <section className="space-y-3">
        <ChatCircleDots size={32} weight="duotone" className="text-primary" />
        <h2 className="font-display text-2xl font-semibold tracking-tight">Seu assistente financeiro</h2>
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li>• Pergunte &quot;como estou esse mês?&quot; ou &quot;onde mais gastei?&quot; e ele consulta seus dados para responder.</li>
          <li>• Peça para registrar um gasto ou classificar lançamentos: ele prepara e você confirma.</li>
          <li>• Funciona com a chave de API do Claude, ChatGPT, Gemini ou OpenRouter. O custo é seu, direto com o provedor.</li>
        </ul>
      </section>

      <SetupForm setup={setup} isCoupleAccount={vm.isCoupleAccount} />

      <p className="text-xs text-muted-foreground">
        Paga uma assinatura (Claude Pro, ChatGPT Plus) e não tem chave de API? Dá para{" "}
        <Link href="/settings#settings-mcp" className="font-medium text-primary hover:underline">
          conectar o Destinne dentro do Claude ou do ChatGPT
        </Link>
        .
      </p>

      <button
        type="button"
        onClick={setup.save}
        disabled={!setup.canSave}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-semibold text-background hover:bg-primary/90 disabled:opacity-50"
      >
        {setup.saving && <CircleNotch size={16} className="animate-spin" />}
        Ligar o assistente
      </button>
    </div>
  )
}

function SettingsSheet({ vm, onClose, onSaved }: { vm: AssistantViewModel; onClose: () => void; onSaved: () => void }) {
  const setup = useAssistantSetup(vm.status, onSaved)
  const remove = () => {
    if (!confirm("Remover a chave? Suas conversas continuam salvas, mas o assistente para de responder até você colocar uma chave de novo.")) return
    void setup.remove()
  }

  return (
    <FormSheet
      title="Configurar o assistente"
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault()
        void setup.save()
      }}
      footer={
        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={!setup.canSave}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-semibold text-background hover:bg-primary/90 disabled:opacity-50"
          >
            {setup.saving && <CircleNotch size={16} className="animate-spin" />}
            Salvar
          </button>
          <button type="button" onClick={remove} disabled={setup.saving} className="py-2 text-sm font-medium text-destructive hover:underline disabled:opacity-50">
            Remover a chave
          </button>
        </div>
      }
    >
      {vm.status?.connection && (
        <p className="mb-6 text-sm text-muted-foreground">
          Usando <span className="font-medium text-foreground">{vm.status.connection.model}</span> com a chave terminada em …
          {vm.status.connection.keyHint}. Trocar de modelo vale para as próximas conversas.
        </p>
      )}
      <SetupForm setup={setup} isCoupleAccount={vm.isCoupleAccount} />
    </FormSheet>
  )
}

function Chat({ vm, onOpenSettings }: { vm: AssistantViewModel; onOpenSettings: () => void }) {
  const [draft, setDraft] = useState("")
  const [drawerOpen, setDrawerOpen] = useState(false)
  const panel = useConversationPanel()
  const { ref: frameRef, height: frameHeight, keyboard } = useFillViewport<HTMLDivElement>()
  const keyboardOpen = keyboard !== null
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Acompanha a resposta chegando (rola só a conversa, não a página).
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: vm.streaming ? "auto" : "smooth" })
  }, [vm.items.length, vm.live?.text, vm.live?.tools.length, vm.pendingText, vm.streaming, keyboardOpen])

  // Altura do campo acompanha o texto (até um limite).
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [draft])

  const submit = (text = draft) => {
    if (!text.trim() || vm.streaming || vm.loadingConversation || !vm.canContinue) return
    void vm.send(text)
    setDraft("")
  }

  const empty = vm.items.length === 0 && !vm.pendingText && !vm.loadingConversation
  const current = vm.conversations.find((c) => c.id === vm.conversationId)
  const title = vm.conversationId ? (current?.title ?? "Conversa") : "Conversa nova"

  return (
    // O -mb no celular desconta parte da folga que o layout deixa para a barra
    // de baixo, para o campo de mensagem ficar logo acima dela.
    <div
      ref={frameRef}
      style={
        keyboard
          ? // A faixa da barra de status só conta enquanto a tela não foi deslocada.
            { top: keyboard.top, height: keyboard.height, paddingTop: `max(0px, calc(env(safe-area-inset-top) - ${keyboard.top}px))` }
          : frameHeight
            ? { height: frameHeight }
            : undefined
      }
      className={cn(
        "flex",
        // Com o teclado aberto, cobre a área visível inteira, por cima do
        // cabeçalho e da barra de baixo.
        keyboard ? "fixed inset-x-0 z-[60] bg-background px-4 pb-2" : "-mb-[3.25rem] -mt-3 h-[calc(100dvh-12rem)] gap-6 md:my-0",
      )}
    >
      {panel.open && (
        <aside aria-label="Conversas" className="hidden w-60 shrink-0 flex-col md:flex">
          <ConversationPanel vm={vm} />
        </aside>
      )}

      <section aria-label="Conversa" className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-11 shrink-0 items-center gap-1 border-b border-border">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Ver conversas"
            className="-ml-2 rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
          >
            <ChatsCircle size={20} />
          </button>
          <button
            type="button"
            onClick={panel.toggle}
            aria-label={panel.open ? "Esconder as conversas" : "Mostrar as conversas"}
            aria-expanded={panel.open}
            className="-ml-2 hidden rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground md:block"
          >
            <SidebarSimple size={20} />
          </button>
          <p className="min-w-0 flex-1 truncate px-1 text-sm font-medium text-foreground">{title}</p>
          <button
            type="button"
            onClick={() => void vm.openConversation(null)}
            aria-label="Nova conversa"
            className={cn(
              "rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground",
              // Celular: só dentro de uma conversa. Desktop: só com a lista
              // fechada (aberta, o botão dela já faz isso).
              vm.conversationId ? "block" : "hidden",
              panel.open ? "md:hidden" : "md:block",
            )}
          >
            <NotePencil size={20} />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configurar o assistente"
            className="-mr-2 rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
          >
            <GearSix size={20} />
          </button>
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-3xl space-y-6 py-5 md:px-2" aria-live="polite">
            {vm.loadingConversation && (
              <div className="space-y-3" aria-busy>
                <Skeleton className="ml-auto h-10 w-2/3 rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            )}

            {empty && (
              <div className="space-y-4 pt-2">
                <p className="text-muted-foreground">Pergunte qualquer coisa sobre as suas finanças. Algumas ideias:</p>
                <div className="flex flex-wrap gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submit(prompt)}
                      className="rounded-full border border-border px-3.5 py-2 text-left text-sm hover:bg-muted"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {vm.items.map((item) =>
              item.role === "user" ? <UserBubble key={item.id} text={item.text} /> : <AssistantMessage key={item.id} item={item} vm={vm} />,
            )}

            {vm.pendingText && <UserBubble text={vm.pendingText} />}
            {vm.live && <LiveMessage turn={vm.live} vm={vm} />}

            {vm.sendError && (
              <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
                {vm.sendError}
              </p>
            )}
          </div>
        </div>

        <div className="mx-auto w-full max-w-3xl shrink-0 pt-2 md:px-2">
          {!vm.canContinue ? (
            <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
              Essa conversa foi com outra IA.{" "}
              <button type="button" onClick={() => void vm.openConversation(null)} className="font-medium text-primary hover:underline">
                Comece uma nova
              </button>{" "}
              para continuar.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
              className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 focus-within:border-ring"
            >
              <label htmlFor="assistant-message" className="sr-only">
                Mensagem para o assistente
              </label>
              {/* 16px no celular: com menos, o iOS dá zoom na tela ao focar o campo. */}
              <textarea
                id="assistant-message"
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    submit()
                  }
                }}
                rows={1}
                maxLength={4000}
                placeholder="Pergunte sobre seus gastos, plano, objetivos…"
                className="max-h-[200px] min-h-[2.5rem] min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base md:text-[15px] outline-none placeholder:text-muted-foreground"
              />
              {vm.streaming ? (
                <button
                  type="button"
                  onClick={vm.stop}
                  aria-label="Parar a resposta"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
                >
                  <Stop size={16} weight="fill" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Enviar"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-background disabled:opacity-40"
                >
                  <ArrowUp size={18} weight="bold" />
                </button>
              )}
            </form>
          )}
          <p className="mt-1.5 px-2 text-center text-[11px] text-muted-foreground">A IA pode errar. Confira os números importantes no app.</p>
        </div>
      </section>

      {/* Celular: a lista abre numa gaveta. */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="rounded-t-3xl bg-card data-[vaul-drawer-direction=bottom]:max-h-[85vh] md:hidden">
          <DrawerTitle className="sr-only">Conversas</DrawerTitle>
          <DrawerDescription className="sr-only">Abra uma conversa, comece outra ou apague as antigas.</DrawerDescription>
          <div className="flex min-h-0 flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            <ConversationPanel vm={vm} touch onDone={() => setDrawerOpen(false)} />
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  )
}

// Lista de conversas: ao lado no desktop, na gaveta no celular (`touch`: a
// lixeira fica sempre à vista, porque não existe hover).
function ConversationPanel({ vm, touch = false, onDone }: { vm: AssistantViewModel; touch?: boolean; onDone?: () => void }) {
  const remove = (id: string) => {
    if (!confirm("Apagar esta conversa?")) return
    void vm.removeConversation(id)
  }
  const open = (id: string | null) => {
    void vm.openConversation(id)
    onDone?.()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => open(null)}
        className="mb-4 flex w-full shrink-0 items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm font-medium hover:bg-muted"
      >
        <NotePencil size={16} /> Nova conversa
      </button>
      {vm.conversations.length > 0 ? (
        <SectionTitle className="mb-2 shrink-0">Conversas</SectionTitle>
      ) : (
        <p className="px-1 text-sm text-muted-foreground">Suas conversas aparecem aqui.</p>
      )}
      {/* Na gaveta não há altura fixa para dividir: a lista tem teto próprio. */}
      <ul className={cn("-mr-2 space-y-0.5 overflow-y-auto overscroll-contain pr-2", touch ? "max-h-[55vh]" : "min-h-0 flex-1")}>
        {vm.conversations.map((c) => {
          const active = c.id === vm.conversationId
          return (
            <li key={c.id} className="group flex items-center gap-1">
              <button
                type="button"
                onClick={() => open(c.id)}
                aria-current={active ? "true" : undefined}
                title={c.title ?? undefined}
                className={cn(
                  "min-w-0 flex-1 truncate rounded-lg px-2.5 text-left text-sm",
                  touch ? "py-3" : "py-1.5",
                  active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {c.title ?? "Sem título"}
              </button>
              <button
                type="button"
                onClick={() => remove(c.id)}
                aria-label={`Apagar a conversa ${c.title ?? ""}`}
                className={cn(
                  "shrink-0 rounded-md text-muted-foreground hover:text-destructive",
                  touch ? "p-2.5" : "p-1.5 opacity-0 focus:opacity-100 group-hover:opacity-100",
                )}
              >
                <Trash size={touch ? 16 : 14} />
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-md bg-primary/10 px-4 py-2.5 text-[15px] text-foreground">{text}</p>
    </div>
  )
}

function ToolLine({ tools }: { tools: Array<{ label: string; status: "start" | "done" | "error" }> }) {
  if (tools.length === 0) return null
  return (
    <ul className="mb-2 space-y-1 text-xs text-muted-foreground">
      {tools.map((tool, i) => (
        <li key={`${tool.label}-${i}`} className="flex items-center gap-1.5">
          {tool.status === "start" ? (
            <CircleNotch size={12} className="animate-spin" />
          ) : tool.status === "error" ? (
            <WarningCircle size={12} />
          ) : (
            <CheckCircle size={12} />
          )}
          {tool.label}
        </li>
      ))}
    </ul>
  )
}

function Actions({ ids, vm }: { ids: string[] | undefined; vm: AssistantViewModel }) {
  const actions = (ids ?? []).map((id) => vm.actions[id]).filter((a): a is AssistantAction => !!a)
  if (actions.length === 0) return null
  return (
    <div className="mt-3 space-y-2">
      {actions.map((action) => (
        <ActionCard
          key={action.id}
          action={action}
          busy={vm.busyActionId === action.id}
          disabled={vm.busyActionId !== null && vm.busyActionId !== action.id}
          onConfirm={() => void vm.confirmAction(action.id)}
          onReject={() => void vm.rejectAction(action.id)}
        />
      ))}
    </div>
  )
}

function AssistantMessage({ item, vm }: { item: TranscriptItem; vm: AssistantViewModel }) {
  const notice = stopNotice(item.stop)
  return (
    <div className="max-w-[95%]">
      {item.tools && item.tools.length > 0 && (
        <p className="mb-2 text-xs text-muted-foreground">Consultou: {item.tools.join(" · ")}</p>
      )}
      {item.text && <MessageText text={item.text} />}
      <Actions ids={item.actionIds} vm={vm} />
      {notice && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
    </div>
  )
}

function LiveMessage({ turn, vm }: { turn: LiveTurn; vm: AssistantViewModel }) {
  const waiting = !turn.text && turn.tools.length === 0 && !turn.error && turn.stop === null
  const notice = stopNotice(turn.stop)
  return (
    <div className="max-w-[95%]">
      <ToolLine tools={turn.tools} />
      {waiting && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CircleNotch size={14} className="animate-spin" /> Pensando…
        </p>
      )}
      {turn.text && <MessageText text={turn.text} />}
      <Actions ids={turn.actionIds} vm={vm} />
      {notice && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
      {turn.error && (
        <p role="alert" className="mt-2 flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
          {turn.error.message}
        </p>
      )}
    </div>
  )
}
