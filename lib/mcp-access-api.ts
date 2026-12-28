// Conectar outras IAs ao Destinne por MCP (ver destinne-api: /mcp-access/*).

import { fetchApi } from "./api"

export interface McpAccess {
  id: string
  name: string
  kind: "PERSONAL" | "OAUTH"
  account: { id: string; name: string | null; isCouple: boolean }
  canWrite: boolean
  lastUsedAt: string | null
  expiresAt: string | null
  createdAt: string
}

export interface McpAccessOverview {
  enabled: boolean
  serverUrl: string | null
  tokens: McpAccess[]
}

export interface McpAuthRequest {
  id: string
  clientName: string
  redirectHost: string
  wantsWrite: boolean
  expiresAt: string
}

export function getMcpAccess(): Promise<McpAccessOverview> {
  return fetchApi("/mcp-access")
}

// O token aparece só nesta resposta.
export function createMcpToken(data: { name: string; write: boolean }): Promise<{ id: string; token: string }> {
  return fetchApi("/mcp-access/tokens", { method: "POST", body: JSON.stringify(data) })
}

export async function revokeMcpToken(id: string): Promise<void> {
  await fetchApi(`/mcp-access/tokens/${id}`, { method: "DELETE" })
}

export function getMcpAuthRequest(id: string): Promise<McpAuthRequest> {
  return fetchApi(`/mcp-access/requests/${id}`)
}

export function approveMcpAuthRequest(id: string, write: boolean): Promise<{ redirectTo: string }> {
  return fetchApi(`/mcp-access/requests/${id}/approve`, { method: "POST", body: JSON.stringify({ write }) })
}

export function denyMcpAuthRequest(id: string): Promise<{ redirectTo: string }> {
  return fetchApi(`/mcp-access/requests/${id}/deny`, { method: "POST" })
}

// Trecho de configuração para clientes que aceitam um servidor MCP remoto com
// cabeçalho (Claude Code, Cursor, VS Code...).
export function claudeCodeCommand(serverUrl: string, token: string): string {
  return `claude mcp add --transport http destinne ${serverUrl} --header "Authorization: Bearer ${token}"`
}

export function mcpJsonConfig(serverUrl: string, token: string): string {
  return JSON.stringify({ mcpServers: { destinne: { type: "http", url: serverUrl, headers: { Authorization: `Bearer ${token}` } } } }, null, 2)
}
