import type { Transaction } from "./types"

// Parcelas da mesma compra que estão no app (GET /transactions/:id/installments).
export interface PurchaseInstallments {
  current: number | null
  installments: number | null
  count: number
  pendingCount: number
}

export interface EditedFields {
  description: string
  amount: number
  categoryId: string | null
  isCasal?: boolean
}

// "PARC 03/12", "3 de 12": o banco nem sempre preenche os campos de parcela.
const INSTALLMENT_TEXT = /\d{1,2}\s*(?:\/|de)\s*\d{1,2}/i

// Vale perguntar à API? Quem decide se é parcela é ela.
export function mayBeInstallment(t: Pick<Transaction, "installments" | "description" | "originalDescription">): boolean {
  return (t.installments ?? 0) > 1 || INSTALLMENT_TEXT.test(t.originalDescription ?? t.description)
}

// O que mudou e pode valer para as outras parcelas (data e cartão nunca valem).
export function sharedChanges(t: Transaction, edited: EditedFields): { labels: string[]; amount: boolean } {
  const labels: string[] = []
  if (edited.description !== t.description) labels.push("o nome")
  if (edited.categoryId !== (t.categoryId ?? null)) labels.push("a categoria")
  if (edited.isCasal !== undefined && edited.isCasal !== !!t.isCasal) labels.push("a marca de despesa do casal")
  return { labels, amount: edited.amount !== t.amount }
}

// Os textos da pergunta, ou null quando "todas" daria no mesmo que "só esta".
export function seriesQuestion(t: Transaction, edited: EditedFields, series: PurchaseInstallments | null): { one: string; all: string; allHint: string } | null {
  if (!series || series.count < 2) return null
  const { labels, amount } = sharedChanges(t, edited)
  const otherPending = series.pendingCount - (t.status === "pending" ? 1 : 0)
  const changesAmount = amount && otherPending > 0
  if (!labels.length && !changesAmount) return null

  const hints: string[] = []
  if (labels.length) {
    const list = labels.length > 1 ? `${labels.slice(0, -1).join(", ")} e ${labels[labels.length - 1]}` : labels[0]
    hints.push(`Muda ${list} em todas, inclusive nas já pagas.`)
  }
  if (amount) hints.push(changesAmount ? "O valor muda só nas que ainda não foram pagas." : "O valor muda só nesta: as outras já foram pagas.")
  hints.push("As datas não mudam.")

  const partial = series.installments !== null && series.count < series.installments
  return {
    one: series.current && series.installments ? `Só esta (${series.current}/${series.installments})` : "Só esta",
    all: partial ? `Todas as ${series.count} que já estão no app` : `Todas as ${series.count} parcelas`,
    allHint: hints.join(" "),
  }
}
