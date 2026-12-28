// Perfil em Configurações. A API normaliza o e-mail (sem espaço nas pontas,
// minúsculas) antes de comparar, e só pede a senha quando ele muda de fato.

function normalizeEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase()
}

// Trocar o e-mail pede a senha atual (destinne-api, ADR-011): o e-mail é o
// login, e quem tivesse só a sessão aberta poderia tomar a conta.
export function emailChangeNeedsPassword(savedEmail: string | null | undefined, editedEmail: string | null | undefined): boolean {
  const edited = normalizeEmail(editedEmail)
  return edited !== "" && edited !== normalizeEmail(savedEmail)
}
