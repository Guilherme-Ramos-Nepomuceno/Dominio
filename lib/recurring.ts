// Recorrentes: quanto cada assinatura/fixa pesa por mês e o andamento das
// parcelas. Lógica pura — sem aliases "@/" — para rodar no test runner do Node.

export type Frequency = "daily" | "weekly" | "monthly" | "yearly"

const PER_MONTH: Record<Frequency, number> = {
  daily: 365 / 12,
  weekly: 52 / 12,
  monthly: 1,
  yearly: 1 / 12,
}

export const RECURRING_OCCURRENCES = 12

// As próximas ocorrências de uma recorrência (sem a primeira). Nascem sempre
// pendentes, inclusive as que já venceram: ter a conta cadastrada não quer
// dizer que ela foi paga. A baixa vem do pagamento no banco ou da pessoa.
export function futureOccurrences(start: Date, frequency: string): { date: Date; status: "pending" }[] {
  return Array.from({ length: RECURRING_OCCURRENCES }, (_, index) => {
    const step = index + 1
    const date = new Date(start)
    if (frequency === "daily") date.setDate(date.getDate() + step)
    else if (frequency === "weekly") date.setDate(date.getDate() + step * 7)
    else if (frequency === "monthly") date.setMonth(date.getMonth() + step)
    else if (frequency === "yearly") date.setFullYear(date.getFullYear() + step)
    date.setHours(0, 0, 0, 0)
    return { date, status: "pending" }
  })
}

// Valor equivalente por mês (semanal ≈ 4,33×; anual ÷ 12). Frequência
// desconhecida conta como mensal.
export function monthlyEquivalent(amount: number, frequency: string | null | undefined): number {
  const factor = PER_MONTH[(frequency ?? "monthly") as Frequency] ?? 1
  return amount * factor
}

export interface InstallmentProgress {
  current: number
  total: number
  left: number // parcelas que ainda vão sair, contando a próxima
  remaining: number // quanto ainda falta pagar
  pct: number // quanto já foi (0–100), contando a próxima como não paga
}

export function installmentProgress(t: { amount: number; installments?: number; currentInstallment?: number }): InstallmentProgress {
  const total = Math.max(1, t.installments || 1)
  const current = Math.min(total, Math.max(1, t.currentInstallment || 1))
  const left = total - current + 1
  return { current, total, left, remaining: t.amount * left, pct: ((current - 1) / total) * 100 }
}

interface SeriesLike {
  id: string
  date: string
  description: string
  amount: number
  parentId?: string
  externalId?: string
  installments?: number
}

// Uma linha por compra parcelada ou recorrência: a mais próxima de vencer. O
// título não serve de chave, porque duas compras podem ter o mesmo nome. Só a
// parcela que veio de extrato, sem vínculo entre si, junta por nome, número de
// parcelas e valor.
export function nextOfEachSeries<T extends SeriesLike>(rows: T[]): T[] {
  const next = new Map<string, T>()
  for (const row of rows) {
    const imported = !row.parentId && !!row.externalId
    const key = imported ? `${row.description}|${row.installments ?? ""}|${Math.round(row.amount)}` : (row.parentId ?? row.id)
    const current = next.get(key)
    if (!current || new Date(row.date) < new Date(current.date)) next.set(key, row)
  }
  return Array.from(next.values())
}

interface RecurringLike {
  amount: number
  type: string
  recurrence?: string | null
}

// Resumo do topo: o que sai por mês (fixas + parcela do mês), o que entra por
// mês em recorrentes de receita, e quanto ainda falta das parcelas.
export function recurringSummary(
  recurring: RecurringLike[],
  installments: { amount: number; type: string; installments?: number; currentInstallment?: number }[],
) {
  let fixedOut = 0
  let fixedIn = 0
  for (const t of recurring) {
    const monthly = monthlyEquivalent(t.amount, t.recurrence)
    if (t.type === "income") fixedIn += monthly
    else fixedOut += monthly
  }
  let installmentsOut = 0
  let installmentsRemaining = 0
  for (const t of installments) {
    if (t.type === "income") continue
    installmentsOut += t.amount
    installmentsRemaining += installmentProgress(t).remaining
  }
  return { monthlyOut: fixedOut + installmentsOut, fixedOut, fixedIn, installmentsOut, installmentsRemaining }
}
