// Termos de uso e Política de privacidade (PRD-002, 5.2 e 5.3). Lógica pura,
// sem aliases "@/", para rodar no test runner do Node.

// Versão vigente. A API tem a mesma constante (src/config/terms.ts) e recusa
// aceite de outra versão. Mudou o texto de um jeito que a pessoa precisa
// saber? Troque a data nos DOIS lugares: todo mundo aceita de novo ao entrar.
export const TERMS_VERSION = "2026-11-29"
export const TERMS_UPDATED_LABEL = "29 de novembro de 2026"

// Canal para pedidos sobre dados pessoais (encarregado, LGPD art. 41). Nulo
// até o e-mail próprio existir: as páginas mostram um aviso no lugar.
export const CONTACT_EMAIL: string | null = null

// Sem aceite, ou com aceite de uma versão antiga: o app pede o aceite antes de seguir.
export function needsTermsAcceptance(termsVersion: string | null | undefined): boolean {
  return termsVersion !== TERMS_VERSION
}
