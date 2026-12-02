"use client"

import { CheckCircle, CircleNotch, WarningCircle, XCircle } from "@phosphor-icons/react"
import type { AssistantAction } from "@/lib/assistant"

// Proposta de mudança do assistente: nada acontece sem "Confirmar".
export function ActionCard({
  action,
  busy,
  disabled,
  onConfirm,
  onReject,
}: {
  action: AssistantAction
  busy: boolean
  disabled?: boolean
  onConfirm: () => void
  onReject: () => void
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5 text-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Proposta do assistente</p>
      <p className="mt-1.5 text-foreground">{action.summary}</p>

      {action.status === "PENDING" ? (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy || disabled}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 font-semibold text-background hover:bg-primary/90 disabled:opacity-50"
          >
            {busy && <CircleNotch size={14} className="animate-spin" />}
            Confirmar
          </button>
          <button
            type="button"
            onClick={onReject}
            disabled={busy || disabled}
            className="rounded-full border border-border px-4 py-1.5 font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"
          >
            Agora não
          </button>
        </div>
      ) : (
        <p className="mt-2 flex items-center gap-1.5 text-xs" role="status">
          {action.status === "CONFIRMED" && (
            <>
              <CheckCircle size={14} weight="fill" className="text-primary" /> Feito
            </>
          )}
          {action.status === "REJECTED" && (
            <>
              <XCircle size={14} className="text-muted-foreground" /> <span className="text-muted-foreground">Recusada</span>
            </>
          )}
          {action.status === "FAILED" && (
            <>
              <WarningCircle size={14} weight="fill" className="text-destructive" />
              <span className="text-destructive">{action.error ?? "Não foi possível aplicar."}</span>
            </>
          )}
        </p>
      )}
    </div>
  )
}
