"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CircleNotch, PlugsConnected, WarningCircle } from "@phosphor-icons/react"
import { BrandWordmark } from "@/components/brand/brand"
import { AccountSwitcher } from "@/components/account/account-switcher"
import { useAccount } from "@/components/account/account-context"
import { Switch } from "@/components/ui/switch"
import { approveMcpAuthRequest, denyMcpAuthRequest, getMcpAuthRequest, type McpAuthRequest } from "@/lib/mcp-access-api"

// "Claude quer acessar o seu Domínio": escolhe a conta (a ativa) e se pode
// alterar dados. Aprovar devolve a pessoa para o cliente com o código.
export function ConsentView() {
  const params = useSearchParams()
  const requestId = params.get("pedido")
  const { selection, isReadOnly, availableAccounts } = useAccount()
  const [request, setRequest] = useState<McpAuthRequest | null>(null)
  const [failure, setError] = useState<string | null>(null)
  const [allowWrite, setAllowWrite] = useState(false)
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null)

  const error = requestId ? failure : "Link de conexão incompleto. Volte ao aplicativo e tente conectar de novo."

  useEffect(() => {
    if (!requestId) return
    getMcpAuthRequest(requestId)
      .then(setRequest)
      .catch((e) => setError(e instanceof Error ? e.message : "Não foi possível abrir o pedido."))
  }, [requestId])

  const accountLabel =
    availableAccounts.find((a) => a.selection.type === selection.type && (a.selection.type === "personal" || (selection.type !== "personal" && a.selection.id === selection.id)))?.label ??
    "Sua conta"

  const respond = async (approve: boolean) => {
    if (!request) return
    setBusy(approve ? "approve" : "deny")
    try {
      const { redirectTo } = approve ? await approveMcpAuthRequest(request.id, allowWrite) : await denyMcpAuthRequest(request.id)
      window.location.assign(redirectTo)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível responder.")
      setBusy(null)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-8">
        <div className="flex items-center justify-between">
          <BrandWordmark className="text-xl" />
          <AccountSwitcher compact />
        </div>

        {error ? (
          <div className="space-y-4">
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-3 text-sm text-destructive">
              <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              {error}
            </p>
            <Link href="/inicio" className="text-sm font-medium text-primary hover:underline">
              Ir para o Domínio
            </Link>
          </div>
        ) : !request ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-busy>
            <CircleNotch size={16} className="animate-spin" /> Carregando o pedido…
          </p>
        ) : (
          <>
            <section className="space-y-3">
              <PlugsConnected size={32} weight="duotone" className="text-primary" />
              <h1 className="font-display text-2xl font-semibold tracking-tight">{request.clientName} quer acessar o seu Domínio</h1>
              <p className="text-sm text-muted-foreground">
                O pedido veio de <span className="font-medium text-foreground">{request.redirectHost}</span>. Se você não começou essa conexão
                agora, recuse.
              </p>
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-card p-4 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Conta</p>
                <p className="mt-1 font-medium text-foreground">{accountLabel}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Para usar outra conta, troque no seletor acima antes de aprovar.</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Poderá</p>
                <ul className="mt-1 space-y-1 text-foreground">
                  <li>• Ler lançamentos, categorias, cartões, plano, objetivos e reservas</li>
                </ul>
              </div>
              {request.wantsWrite && (
                <label className="flex items-start justify-between gap-3">
                  <span>
                    <span className="block font-medium text-foreground">Também registrar e classificar</span>
                    <span className="block text-xs text-muted-foreground">
                      Criar lançamentos e objetivos, classificar e criar regras. O {request.clientName} costuma pedir sua confirmação antes.
                    </span>
                  </span>
                  <Switch checked={allowWrite} onCheckedChange={setAllowWrite} aria-label="Permitir registrar e classificar" />
                </label>
              )}
            </section>

            <p className="text-xs text-muted-foreground">
              Os dados que o {request.clientName} ler vão para a empresa dele, que os trata conforme as regras dela. Você pode desligar esse
              acesso a qualquer momento em Configurações → Conectar outras IAs.
            </p>

            {isReadOnly ? (
              <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                Você está vendo a conta de outra pessoa. Troque para a sua conta ou a do casal para aprovar.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => void respond(true)}
                  disabled={busy !== null}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-semibold text-background hover:bg-primary/90 disabled:opacity-50"
                >
                  {busy === "approve" && <CircleNotch size={16} className="animate-spin" />}
                  Permitir acesso
                </button>
                <button
                  type="button"
                  onClick={() => void respond(false)}
                  disabled={busy !== null}
                  className="w-full rounded-full border border-border px-4 py-3 font-medium hover:bg-muted disabled:opacity-50"
                >
                  Recusar
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
