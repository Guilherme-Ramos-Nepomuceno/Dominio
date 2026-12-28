// Entrada pela raiz "/": quem já tem conta aberta neste aparelho vai direto
// para o app. Atalho instalado antes de "/" virar a página pública continua
// abrindo aqui (o iPhone não atualiza o endereço do ícone).
// Lógica pura, sem aliases "@/", para rodar no test runner do Node.

export const USER_SESSION_KEY = "finance-user-session"
export const APP_HOME = "/inicio"

// O demo não conta: quem está nele volta à página pública para criar a conta.
export function opensAppFromRoot(user: { isDemo?: boolean } | null): boolean {
  return !!user && user.isDemo !== true
}

// A mesma regra antes da primeira pintura, senão a página pública pisca até o
// React carregar. Esconde o corpo porque a página segue pintando até a troca.
// Texto fixo, sem montar código com variáveis: o teste confere que a chave e o
// destino são os mesmos das constantes acima.
export const ROOT_ENTRY_SCRIPT = `(function(){try{var u=JSON.parse(localStorage.getItem("finance-user-session"));if(u&&u.isDemo!==true){var s=document.createElement("style");s.textContent="body{display:none}";document.head.appendChild(s);location.replace("/inicio")}}catch(e){}})()`
