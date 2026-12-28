"use client"

import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Copy, PlugsConnected, Trash } from "@phosphor-icons/react"
import { SectionTitle } from "@/app/plan/components/plan-ui"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { useAccount } from "@/components/account/account-context"
import { getCurrentUser } from "@/lib/auth"
import {
  claudeCodeCommand,
  createMcpToken,
  getMcpAccess,
  mcpJsonConfig,
  revokeMcpToken,
  type McpAccess,
} from "@/lib/mcp-access-api"

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        })
      }}
      aria-label={label}
      className="shrink-0 rounded-md border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}

function Snippet({ text, label }: { text: string; label: string }) {
  return (
    <div className="flex items-start gap-2">
      <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-muted px-3 py-2 text-xs">
        <code>{text}</code>
      </pre>
      <CopyButton text={text} label={label} />
    </div>
  )
}

const dateBR = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })

// Configurações > Conectar outras IAs: o Destinne como servidor MCP dentro do
// Claude, ChatGPT, Claude Code, Cursor... Lista os acessos e cria token pessoal.
export function ConnectedAisSection() {
  const queryClient = useQueryClient()
  const { isReadOnly } = useAccount()
  const userId = getCurrentUser()?.id ?? "anon"
  const query = useQuery({ queryKey: ["mcp-access", userId], queryFn: getMcpAccess })
  const [name, setName] = useState("")
  const [write, setWrite] = useState(false)
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["mcp-access", userId] })

  const create = async () => {
    setCreating(true)
    setError(null)
    try {
      const result = await createMcpToken({ name: name.trim(), write })
      setCreated(result.token)
      setName("")
      setWrite(false)
      void refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível criar o acesso.")
    } finally {
      setCreating(false)
    }
  }

  const revoke = async (access: McpAccess) => {
    if (!confirm(`Desligar o acesso "${access.name}"? Ele para de funcionar na hora.`)) return
    await revokeMcpToken(access.id)
    void refresh()
  }

  if (query.isPending) {
    return (
      <section className="space-y-3">
        <SectionTitle>Conectar outras IAs</SectionTitle>
        <Skeleton className="h-20 rounded-xl" />
      </section>
    )
  }
  const data = query.data
  if (!data?.enabled || !data.serverUrl) return null

  return (
    <section id="settings-mcp" aria-labelledby="settings-mcp-title" className="scroll-mt-24 space-y-4">
      <SectionTitle id="settings-mcp-title">Conectar outras IAs</SectionTitle>

      <div className="space-y-2 text-sm">
        <p className="flex items-start gap-2 text-muted-foreground">
          <PlugsConnected size={18} weight="duotone" className="mt-0.5 shrink-0 text-foreground" />
          Use o Destinne de dentro do Claude, do ChatGPT ou de outra IA que aceite conectores (MCP). Ela consulta seus dados e, se você
          deixar, registra e classifica lançamentos.
        </p>
        <p className="text-muted-foreground">
          No Claude ou no ChatGPT: adicione um <span className="font-medium text-foreground">conector personalizado</span> com o endereço
          abaixo. Ele vai abrir o Destinne para você aprovar.
        </p>
        <Snippet text={data.serverUrl} label="Copiar o endereço do servidor" />
      </div>

      {data.tokens.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {data.tokens.map((access) => (
            <li key={access.id} className="flex items-center gap-3 px-3 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{access.name}</p>
                <p className="text-xs text-muted-foreground">
                  {access.account.isCouple ? "Conta do casal" : "Conta pessoal"} · {access.canWrite ? "lê e altera" : "só leitura"}
                  {access.lastUsedAt ? ` · usado em ${dateBR(access.lastUsedAt)}` : " · ainda não usado"}
                  {access.expiresAt ? ` · vence em ${dateBR(access.expiresAt)}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void revoke(access)}
                aria-label={`Desligar o acesso ${access.name}`}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-destructive"
              >
                <Trash size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!isReadOnly && (
        <details className="rounded-xl border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Claude Code, Cursor, VS Code: criar um token</summary>
          <div className="mt-3 space-y-3">
            {created ? (
              <div className="space-y-3">
                <p className="text-muted-foreground">
                  Copie agora: o token não aparece de novo. Ele vale para a conta que está ativa e vence em 180 dias.
                </p>
                <p className="text-xs font-medium">Claude Code</p>
                <Snippet text={claudeCodeCommand(data.serverUrl, created)} label="Copiar o comando do Claude Code" />
                <p className="text-xs font-medium">Cursor, VS Code e outros (mcp.json)</p>
                <Snippet text={mcpJsonConfig(data.serverUrl, created)} label="Copiar a configuração" />
                <button type="button" onClick={() => setCreated(null)} className="text-sm font-medium text-primary hover:underline">
                  Pronto
                </button>
              </div>
            ) : (
              <>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome (ex: Claude Code no notebook)" maxLength={60} aria-label="Nome do acesso" />
                <label className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Pode registrar e classificar</span>
                  <Switch checked={write} onCheckedChange={setWrite} aria-label="Pode registrar e classificar" />
                </label>
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void create()}
                  disabled={!name.trim() || creating}
                  className="rounded-full bg-primary px-4 py-2 font-semibold text-background hover:bg-primary/90 disabled:opacity-50"
                >
                  Criar token
                </button>
              </>
            )}
          </div>
        </details>
      )}
    </section>
  )
}
