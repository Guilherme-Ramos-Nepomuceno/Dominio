// Mês escolhido no seletor: vale até o mês virar. Guarda junto o mês corrente
// de quando foi escolhido; quando ele muda, a escolha caduca e o app volta a
// acompanhar o mês de hoje.
//
// Lógica pura (sem aliases "@/" nem imports de runtime), testável com node:test.

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/

export function serializeMonthChoice(month: string, currentMonth: string): string {
  return JSON.stringify({ month, chosenIn: currentMonth })
}

// O formato antigo (só "YYYY-MM") não diz quando foi escolhido: conta como vencido.
export function resolveMonthChoice(stored: string | null, currentMonth: string): string {
  if (!stored) return currentMonth
  try {
    const choice = JSON.parse(stored)
    if (choice?.chosenIn === currentMonth && MONTH_KEY.test(choice.month)) return choice.month
  } catch {
    // formato antigo ou valor corrompido
  }
  return currentMonth
}
