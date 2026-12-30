"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { looksLikeSubscription } from "@/lib/rules"
import { cn } from "@/lib/utils"

interface InstallmentRuleDialogProps {
  // null = fechado.
  label: string | null
  categoryName: string
  isSaving: boolean
  onSubscription: () => void
  onPurchase: () => void
  onClose: () => void
}

// Antes de uma compra parcelada virar regra: é compra ou assinatura? A regra
// vale para a loja inteira, então só faz sentido no que se repete. O título só
// deixa uma opção marcada; quem decide é a pessoa.
export function InstallmentRuleDialog({ label, ...props }: InstallmentRuleDialogProps) {
  return (
    <Dialog open={label !== null} onOpenChange={(open) => !open && !props.isSaving && props.onClose()}>
      <DialogContent className="max-w-md">{label !== null && <Question key={label} label={label} {...props} />}</DialogContent>
    </Dialog>
  )
}

function Question({ label, categoryName, isSaving, onSubscription, onPurchase, onClose }: InstallmentRuleDialogProps & { label: string }) {
  const [kind, setKind] = useState<"subscription" | "purchase">(looksLikeSubscription(label) ? "subscription" : "purchase")
  const options = [
    { value: "purchase", title: "Compra parcelada", text: "Termina na última parcela. Não vira regra, e o app não sugere mais esta loja." },
    { value: "subscription", title: "Assinatura ou conta fixa", text: `Continua se repetindo. Tudo o que vier desta loja entra em ${categoryName}.` },
  ] as const

  return (
    <>
      <DialogHeader>
        <DialogTitle>“{label}” é compra ou assinatura?</DialogTitle>
        <DialogDescription>Você classificou parcelas deste lugar. A regra vale para tudo o que vier dele, não só para esta compra.</DialogDescription>
      </DialogHeader>
      <div role="radiogroup" aria-label="Tipo" className="space-y-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={kind === o.value}
            onClick={() => setKind(o.value)}
            className={cn(
              "w-full rounded-xl border p-3 text-left transition-colors",
              kind === o.value ? "border-foreground bg-foreground/[0.04]" : "border-border hover:bg-muted/50",
            )}
          >
            <span className="block text-sm font-semibold text-foreground">{o.title}</span>
            <span className="block text-xs text-muted-foreground">{o.text}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose} disabled={isSaving} className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold">
          Agora não
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={kind === "subscription" ? onSubscription : onPurchase}
          className="flex-1 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background disabled:opacity-50"
        >
          {isSaving ? "Salvando..." : kind === "subscription" ? "Criar regra" : "Não criar regra"}
        </button>
      </div>
    </>
  )
}
