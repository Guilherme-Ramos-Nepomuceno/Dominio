// Catálogo do `npm run telas`: nome e seção de cada rota e as "cenas" (sheets,
// diálogos e painéis que abrem por cima de uma tela). Rota nova em app/ entra
// sozinha no quadro, na seção "Sem seção", até ganhar nome aqui.
import fs from "node:fs"
import path from "node:path"

export const SECTIONS = ["Dia a dia", "Planejamento", "Contas e cartões", "Organização", "IA", "Conta", "Público", "Sem seção"]

// public: abre sem sessão. resolve: rota dinâmica, chega nela clicando a partir de outra.
export const PAGES = [
  { id: "landing", route: "/", title: "Landing", section: "Público", public: true },
  { id: "login", route: "/login", title: "Login", section: "Público", public: true },
  { id: "termos", route: "/termos", title: "Termos de uso", section: "Público", public: true },
  { id: "privacidade", route: "/privacidade", title: "Privacidade", section: "Público", public: true },
  { id: "join", route: "/join/[token]", path: "/join/convite-de-exemplo", title: "Convite (link inválido)", section: "Público", public: true },

  { id: "inicio", route: "/inicio", title: "Home", section: "Dia a dia" },
  { id: "week", route: "/week", title: "Minha semana", section: "Dia a dia" },
  { id: "inbox", route: "/inbox", title: "A classificar", section: "Dia a dia" },
  { id: "new", route: "/new", title: "Nova transação", section: "Dia a dia" },
  { id: "transfer", route: "/transfer", title: "Transferir", section: "Dia a dia" },
  { id: "pending", route: "/pending", title: "Pendentes", section: "Dia a dia" },

  { id: "plan", route: "/plan", title: "Planejar", section: "Planejamento" },
  { id: "plan-group", route: "/plan/[groupId]", title: "Detalhe do grupo", section: "Planejamento", resolve: { from: "/plan", click: { css: 'a[href^="/plan/"]' } } },
  { id: "month-closing", route: "/month-closing", title: "Fechamento", section: "Planejamento" },
  { id: "stats", route: "/stats", title: "Bússola", section: "Planejamento" },
  { id: "goals", route: "/goals", title: "Objetivos", section: "Planejamento" },
  { id: "savings", route: "/savings", title: "Reservas", section: "Planejamento" },
  { id: "savings-invested", route: "/savings?view=invested", title: "Reservas · investido", section: "Planejamento" },

  { id: "cards", route: "/cards", title: "Cartões", section: "Contas e cartões" },
  { id: "invoices", route: "/invoices", title: "Faturas", section: "Contas e cartões" },
  { id: "bank-sync", route: "/bank-sync", title: "Sincronização bancária", section: "Contas e cartões" },

  { id: "categories", route: "/categories", title: "Categorias", section: "Organização" },
  { id: "recurring", route: "/recurring", title: "Recorrentes", section: "Organização" },
  { id: "rules", route: "/rules", title: "Regras", section: "Organização" },
  { id: "all-menus", route: "/all-menus", title: "Todos os menus", section: "Organização" },

  { id: "assistant", route: "/assistant", title: "Assistente", section: "IA" },
  { id: "conectar-ia", route: "/conectar-ia", title: "Conectar IA", section: "IA" },

  { id: "settings", route: "/settings", title: "Configurações", section: "Conta" },
  { id: "admin", route: "/admin", title: "Admin", section: "Conta", skip: "precisa de conta admin (o demo não é)" },
]

// Cenas: abrem por cima de uma tela. steps: lista de [ação, alvo], ou
// { celular: [...], desktop: [...] } quando o caminho muda com o tamanho.
//   ["click", alvo]  sempre o primeiro que achar (alvos: ver locate() em scripts/telas.mjs)
//   ["wait", ms]   ["press", tecla]
// mock: { "/rota-da-api": resposta } quando a cena pede um estado que o demo não tem.
// skip: motivo para ficar fora do quadro (aparece na lista "Fora do quadro").
const plus = (name) => ["click", { name, visible: true }]
const cardMenu = (item) => [["click", { name: /^Mais ações de / }], ["click", { role: "menuitem", name: item }]]
const MONTH = /^(Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro)/

export const SCENES = [
  // Em qualquer tela
  { id: "registro-rapido", route: "/inicio", title: "Registro rápido", section: "Dia a dia", steps: [plus("Registrar")] },
  { id: "transacao-editar", route: "/inicio", title: "Editar transação", section: "Dia a dia", steps: [["click", { role: "button", in: { role: "region", name: "Transações recentes" } }]] },
  {
    id: "parcela-editar-todas", route: "/stats", title: "Editar só esta parcela ou todas", section: "Dia a dia",
    steps: [["click", { text: "Notebook", visible: true }], ["click", { name: "Mercado", in: { role: "dialog", name: "Editar despesa" } }], ["click", { name: "Salvar", exact: true }]],
  },
  // O sino não tem nome acessível: acha pelo botão de popover sem texto.
  { id: "notificacoes", route: "/inicio", title: "Notificações", section: "Dia a dia", steps: [["click", { css: 'button[aria-haspopup="dialog"]', visible: true, noText: true }]] },
  { id: "seletor-mes", route: "/inicio", title: "Escolher o mês", section: "Dia a dia", steps: [["click", { name: MONTH, visible: true }]] },
  {
    id: "trocar-conta", route: "/inicio", title: "Trocar de conta", section: "Conta",
    steps: { celular: [["click", { name: /Trocar de conta/ }]], desktop: [["click", { name: /\(você\)/, visible: true }]] },
  },

  // Guia (coachmarks): guide é o estado que a API devolve na captura; tour
  // ausente = nunca visto. Os outros tours só aparecem com o de Planejar feito.
  { id: "guia-home", route: "/inicio", title: "Guia da Home", section: "Dia a dia", guide: { plan: { done: true } }, steps: [["wait", 800]] },
  { id: "guia-semana", route: "/week", title: "Guia da semana", section: "Dia a dia", guide: { plan: { done: true } }, steps: [["wait", 800]] },
  { id: "guia-inbox", route: "/inbox", title: "Guia da caixa de entrada", section: "Dia a dia", guide: { plan: { done: true } }, steps: [["wait", 800]] },

  // Planejamento
  { id: "plano-desejo-novo", route: "/plan", title: "Novo desejo", section: "Planejamento", steps: [["click", { name: "Adicionar desejo", visible: true }]] },
  { id: "plano-desejo-editar", route: "/plan", title: "Editar desejo", section: "Planejamento", steps: cardMenu("Editar") },
  { id: "plano-comprei", route: "/plan", title: "Comprei o desejo", section: "Planejamento", steps: [["click", { name: "Comprei", visible: true }]] },
  { id: "objetivos-novo", route: "/goals", title: "Novo objetivo", section: "Planejamento", steps: [plus("Novo objetivo")] },
  { id: "objetivos-editar", route: "/goals", title: "Editar objetivo", section: "Planejamento", steps: [["click", { name: /^Editar /, visible: true }]] },
  { id: "objetivos-separar", route: "/goals", title: "Separar para o objetivo", section: "Planejamento", steps: [["click", { name: /Mudar a separação|Separar de uma reserva/ }]] },
  { id: "reservas-nova", route: "/savings", title: "Nova reserva", section: "Planejamento", steps: [plus("Nova reserva")] },
  { id: "reservas-detalhe", route: "/savings", title: "Detalhe da reserva", section: "Planejamento", steps: [["click", { name: /Reserva de emergência/ }]] },
  { id: "reservas-editar", route: "/savings", title: "Editar reserva", section: "Planejamento", steps: [["click", { name: /Reserva de emergência/ }], ["click", { name: "Editar reserva" }]] },
  { id: "reservas-registrar", route: "/savings?view=invested", title: "Registrar o que tenho guardado", section: "Planejamento", steps: [["click", { name: "Registrar o que tenho guardado", visible: true }]] },
  { id: "reservas-fonte", route: "/savings?view=invested", title: "Detalhe do investimento", section: "Planejamento", steps: [["click", { name: /Tesouro Selic/ }]] },
  { id: "plano-confirmado", route: "/plan", title: "Plano confirmado", section: "Planejamento", skip: "só abre confirmando um plano, o que muda os dados do demo" },
  { id: "reservas-destino", route: "/savings?view=invested", title: "Para onde vai esse valor", section: "Planejamento", skip: "precisa de investimento sincronizado com o banco (o demo não tem)" },

  // Contas e cartões
  { id: "cartoes-novo", route: "/cards", title: "Novo cartão ou conta", section: "Contas e cartões", steps: [plus("Adicionar cartão")] },
  { id: "cartoes-editar", route: "/cards", title: "Editar cartão", section: "Contas e cartões", steps: cardMenu("Editar") },
  { id: "cartoes-importar", route: "/cards", title: "Importar extrato", section: "Contas e cartões", steps: cardMenu("Importar extrato") },
  { id: "cartoes-juntar", route: "/cards", title: "Juntar cartões", section: "Contas e cartões", steps: cardMenu("Juntar com outro") },
  { id: "banco-credencial", route: "/bank-sync", title: "Conectar com a própria credencial", section: "Contas e cartões", skip: "a conexão com o banco fica desligada no demo" },

  // Organização
  { id: "categorias-nova", route: "/categories", title: "Nova categoria", section: "Organização", steps: [plus("Nova categoria")] },
  { id: "categorias-editar", route: "/categories", title: "Editar categoria", section: "Organização", steps: [["click", { name: /^Editar / }]] },
  { id: "categorias-historico", route: "/categories", title: "Histórico da categoria", section: "Organização", steps: [["click", { role: "heading", level: 3, name: "Mercado" }]] },
  { id: "regras-nova", route: "/rules", title: "Nova regra", section: "Organização", steps: [plus("Nova regra")] },
  {
    id: "regras-parcelada", route: "/rules", title: "Compra ou assinatura?", section: "Organização",
    mock: {
      "/categories": [{ id: "compras", name: "Compras", color: "#000", type: "EXPENSE" }],
      "/category-rules/suggestions": [{ merchantKey: "magazine luiza", categoryId: "compras", label: "Magazine Luiza", count: 2, fromInstallments: true }],
    },
    steps: [["click", { name: "Virar regra" }]],
  },
  { id: "inbox-aceitar", route: "/inbox", title: "Aceitar sugestões", section: "Dia a dia", skip: "só aparece com 2+ grupos de sugestão; depende da data do demo" },

  // IA
  { id: "assistente-conversas", route: "/assistant", title: "Conversas do assistente (celular)", section: "IA", skip: "o assistente fica desligado no demo" },

  // Conta
  { id: "excluir-conta", route: "/settings", title: "Excluir minha conta", section: "Conta", skip: "escondido no demo" },
]

// Rotas de app/**/page.tsx, no formato do Next ("/plan/[groupId]").
export function discoverRoutes(appDir) {
  const routes = []
  const walk = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        if (entry.name === "page.tsx" || entry.name === "page.ts") routes.push(prefix || "/")
        continue
      }
      if (entry.name.startsWith("_") || entry.name === "components" || entry.name === "hooks") continue
      // Grupo de rota "(nome)" não entra na URL.
      const segment = /^\(.*\)$/.test(entry.name) ? "" : `/${entry.name}`
      walk(path.join(dir, entry.name), prefix + segment)
    }
  }
  walk(appDir, "")
  return routes.sort()
}
