import { Suspense } from "react"
import { ConsentView } from "./consent-view"

// Tela de aprovação do OAuth do MCP: um cliente (Claude, ChatGPT...) pediu
// acesso à conta; a pessoa escolhe a conta e se ele pode alterar dados.
export default function ConnectAiPage() {
  return (
    <Suspense fallback={null}>
      <ConsentView />
    </Suspense>
  )
}
