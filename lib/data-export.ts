// Exportação dos dados (PRD-002, seção 5.6). Lógica pura, sem aliases "@/",
// para rodar no test runner do Node; o download em si fica no ViewModel.

// destinne-dados-AAAA-MM-DD.json (ou destinne-casal-...), na data local.
export function exportFileName(date: Date, couple = false): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `destinne-${couple ? "casal" : "dados"}-${day}.json`
}
