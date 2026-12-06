// Tela de aprovação do MCP (/conectar-ia, ADR-040). O nome do cliente vem do
// registro dinâmico do OAuth, e qualquer um registra um cliente chamado
// "Claude". O que não dá para falsificar é o endereço que recebe o código
// (redirect_uri): é por ele que a pessoa decide.

// Clientes web conhecidos, pelo endereço para onde mandam o código.
const KNOWN_HOSTS: Record<string, string> = {
  "claude.ai": "Claude",
  "chatgpt.com": "ChatGPT",
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"])

export type RedirectTrust =
  | { kind: "conhecido"; name: string }
  // Aplicativo no próprio computador (Claude Code, Cursor...): o código não sai da máquina.
  | { kind: "local" }
  | { kind: "desconhecido" }

// `host` como a API manda (URL.host): pode trazer a porta.
export function redirectTrust(host: string): RedirectTrust {
  const hostname = host.trim().toLowerCase().replace(/:\d+$/, "")
  const name = KNOWN_HOSTS[hostname]
  if (name) return { kind: "conhecido", name }
  if (LOCAL_HOSTS.has(hostname) || hostname.endsWith(".localhost")) return { kind: "local" }
  return { kind: "desconhecido" }
}
