"use client"

import { useState } from "react"
import { SectionTitle } from "@/app/plan/components/plan-ui"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useDuplicateCategoriesQuery } from "@/hooks/queries"
import { toast } from "@/hooks/use-toast"
import { mergeCategories, type DuplicateCategoryGroup } from "@/lib/storage"

const launches = (count: number) => (count === 1 ? "1 lançamento" : `${count} lançamentos`)

// Categorias repetidas ("Mercado" e "mercado"), criadas antes de o app passar a
// reaproveitar o nome. Só aparece quando há alguma, e só junta com confirmação.
export function DuplicateCategoriesSection() {
  const groups = useDuplicateCategoriesQuery().data ?? []
  const [confirming, setConfirming] = useState<DuplicateCategoryGroup | null>(null)
  const [isMerging, setIsMerging] = useState(false)

  if (groups.length === 0) return null

  const merge = async (group: DuplicateCategoryGroup) => {
    const [keep, ...others] = group.categories
    setIsMerging(true)
    try {
      for (const other of others) await mergeCategories(keep.id, other.id)
      toast({ title: "Categorias juntadas", description: `Tudo está em ${keep.name}.`, variant: "success" })
    } catch (error: any) {
      toast({ title: "Não foi possível juntar", description: error?.message || "Tente novamente.", variant: "destructive" })
    } finally {
      setIsMerging(false)
      setConfirming(null)
    }
  }

  const moved = confirming?.categories.slice(1).reduce((sum, c) => sum + c.transactionCount, 0) ?? 0

  return (
    <section aria-labelledby="cat-duplicates">
      <SectionTitle id="cat-duplicates">Repetidas</SectionTitle>
      <ul className="mt-2 divide-y divide-border">
        {groups.map((group) => (
          <li key={group.categories[0].id} className="flex items-center gap-3 py-3">
            <div className="flex-1 min-w-0">
              {group.categories.map((c) => (
                <p key={c.id} className="truncate text-sm text-foreground">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums"> · {launches(c.transactionCount)}</span>
                </p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setConfirming(group)}
              className="shrink-0 rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background hover:bg-foreground/90 transition-colors"
            >
              Juntar
            </button>
          </li>
        ))}
      </ul>

      <AlertDialog open={!!confirming} onOpenChange={(open) => !open && !isMerging && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Juntar tudo em “{confirming?.categories[0].name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {moved > 0 ? `${launches(moved)} ${moved === 1 ? "muda" : "mudam"} de categoria. ` : ""}
              Regras e valores planejados vão junto, e a repetida é apagada. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMerging}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={isMerging}
              onClick={(e) => {
                // Fica aberto até terminar, para não parecer que já juntou.
                e.preventDefault()
                if (confirming) void merge(confirming)
              }}
            >
              {isMerging ? "Juntando..." : "Juntar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
