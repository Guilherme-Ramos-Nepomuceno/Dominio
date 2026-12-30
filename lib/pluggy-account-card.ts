// Conta vista no banco (Pluggy) → cadastro de cartão já preenchido. A sugestão
// vem pronta da API; aqui fica como a tela a apresenta. Pura, testável com
// node:test.
import type { Card, PaymentMethod } from "./types"

export interface PluggyCardSuggestion {
  name: string
  bankName: Card["bankName"]
  lastDigits: string | null
  kind: "CARD" | "CHECKING" | "SAVINGS"
  hasCredit: boolean
  hasDebit: boolean
  limit: number | null
  closingDate: number | null
  dueDate: number | null
}

export function cardFromSuggestion(s: PluggyCardSuggestion): Partial<Card> {
  return {
    name: s.name,
    bankName: s.bankName,
    lastDigits: s.lastDigits ?? undefined,
    kind: s.kind.toLowerCase() as Card["kind"],
    hasCredit: s.hasCredit,
    hasDebit: s.hasDebit,
    limit: s.limit ?? undefined,
    closingDate: s.closingDate ?? undefined,
    dueDate: s.dueDate ?? undefined,
  }
}

// O que o banco não informou e a pessoa pode completar.
export function missingFromBank(s: PluggyCardSuggestion): string[] {
  const missing: string[] = []
  if (s.bankName === "other") missing.push("o banco")
  if (!s.lastDigits) missing.push("o final")
  if (s.hasCredit) {
    if (s.limit === null) missing.push("o limite")
    if (s.closingDate === null) missing.push("o dia de fechamento")
    if (s.dueDate === null) missing.push("o dia de vencimento")
  }
  return missing
}

export function prefillNote(s: PluggyCardSuggestion): string {
  const missing = missingFromBank(s)
  if (missing.length === 0) return "Preenchido com os dados do banco. Confira e salve."
  const last = missing[missing.length - 1]
  const list = missing.length === 1 ? last : `${missing.slice(0, -1).join(", ")} e ${last}`
  return `Preenchido com os dados do banco. Ele não informou ${list}: complete o que souber.`
}

// Cartão que é crédito e débito: o tipo da conta no banco já diz o lado.
export function paymentMethodForAccount(accountType: string, card?: Pick<Card, "hasCredit" | "hasDebit">): PaymentMethod | "" {
  if (!card?.hasCredit || !card.hasDebit) return ""
  return accountType === "CREDIT" ? "credit" : "debit"
}
