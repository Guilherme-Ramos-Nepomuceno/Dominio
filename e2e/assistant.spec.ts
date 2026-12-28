import { expect, test, type Page } from "@playwright/test"
import { API_URL, createAccount, login } from "./support/accounts"
import { q, sql } from "./support/db"

// Assistente com IA e conexão por MCP. O que depende do provedor de IA (conferir
// a chave, a resposta do modelo) é simulado na rede; o resto (conexão, conversa,
// proposta, confirmação, OAuth do MCP) é a API e o banco de verdade.

const id = (prefix: string) => `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 8)}`

// Conexão já configurada, direto no banco (a chave nunca é usada: o chat é simulado).
function seedConnection(userId: string) {
  sql(`INSERT INTO "AiConnection" (id, "userId", provider, model, "apiKeyCiphertext", "keyHint", "dataConsentAt", "updatedAt")
       VALUES (${q(id("conn"))}, ${q(userId)}, 'ANTHROPIC', 'claude-opus-5-5', 'cifrado-de-mentira', 'a1b2', now(), now())`)
}

async function mockSse(page: Page, events: unknown[]) {
  await page.route(`${API_URL}/assistant/chat`, (route) =>
    route.fulfill({
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Access-Control-Allow-Origin": "*" },
      body: events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""),
    }),
  )
}

test.describe("Assistente com IA", () => {
  test("configuração: confere a chave, escolhe o modelo e só liga com o aceite", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.route(`${API_URL}/assistant/models`, (route) =>
      route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ models: ["claude-opus-5-5", "claude-sonnet-5-5"] }) }),
    )
    await page.goto("/assistant")

    await expect(page.getByRole("heading", { name: "Seu assistente financeiro" })).toBeVisible()
    await page.getByRole("radio", { name: "ChatGPT (OpenAI)" }).click()
    await page.getByLabel("Chave de API").fill("sk-ant-api03-chave-do-claude-no-lugar-errado")
    await expect(page.getByText("Essa chave não parece ser desse provedor")).toBeVisible()

    await page.getByRole("radio", { name: "Claude (Anthropic)" }).click()
    await page.getByLabel("Chave de API").fill("sk-ant-api03-uma-chave-com-formato-certo-1234")
    await page.getByRole("button", { name: "Conferir" }).click()
    await expect(page.getByRole("combobox", { name: "Modelo" })).toContainText("claude-opus-5-5")

    const turnOn = page.getByRole("button", { name: "Ligar o assistente" })
    await expect(turnOn).toBeDisabled()
    await page.getByRole("checkbox").check()
    await expect(turnOn).toBeEnabled()
  })

  test("conversa: resposta em stream e proposta confirmada vira objetivo de verdade", async ({ page, request }) => {
    const account = await createAccount(request)
    seedConnection(account.id)
    const conversationId = id("conv")
    const actionId = id("act")
    sql(`INSERT INTO "AssistantConversation" (id, "ownerId", "accountId", provider, model, "systemPrompt", messages, transcript, title, "updatedAt")
         VALUES (${q(conversationId)}, ${q(account.id)}, ${q(account.id)}, 'ANTHROPIC', 'claude-opus-5-5', 'x', '[]', '[]', 'Viagem', now())`)
    sql(`INSERT INTO "AssistantAction" (id, "conversationId", "toolName", input, summary)
         VALUES (${q(actionId)}, ${q(conversationId)}, 'criar_objetivo', '{"name":"Viagem para Lisboa","targetAmount":12000,"deadline":null}', 'Criar o objetivo "Viagem para Lisboa" de R$ 12.000,00')`)
    const action = { id: actionId, toolName: "criar_objetivo", summary: 'Criar o objetivo "Viagem para Lisboa" de R$ 12.000,00', status: "PENDING" }

    await login(page, account)
    await mockSse(page, [
      { type: "conversation", id: conversationId, title: null },
      { type: "tool", name: "objetivos_e_reservas", label: "Olhando objetivos e reservas", status: "start" },
      { type: "tool", name: "objetivos_e_reservas", label: "Olhando objetivos e reservas", status: "done" },
      { type: "text", delta: "Você ainda não tem **nenhum objetivo**. " },
      { type: "text", delta: "Preparei um para a viagem:" },
      { type: "action", action },
      { type: "done", stop: "end" },
    ])
    // A conversa gravada que a tela recarrega no fim (a API real não tem a resposta simulada).
    await page.route(`${API_URL}/assistant/conversations/${conversationId}`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({
          id: conversationId, title: "Viagem", provider: "ANTHROPIC", model: "claude-opus-5-5", updatedAt: new Date().toISOString(), canContinue: true,
          transcript: [
            { id: "u1", role: "user", text: "Quero juntar 12 mil para Lisboa", at: new Date().toISOString() },
            { id: "a1", role: "assistant", text: "Você ainda não tem **nenhum objetivo**. Preparei um para a viagem:", tools: ["Olhando objetivos e reservas"], actionIds: [actionId], stop: "end", at: new Date().toISOString() },
          ],
          actions: [action],
        }),
      }),
    )

    await page.goto("/assistant")
    await page.getByLabel("Mensagem para o assistente").fill("Quero juntar 12 mil para Lisboa")
    await page.getByRole("button", { name: "Enviar" }).click()

    await expect(page.getByText("Quero juntar 12 mil para Lisboa")).toBeVisible()
    await expect(page.getByText("nenhum objetivo", { exact: true })).toHaveJSProperty("tagName", "STRONG")
    await expect(page.getByText("Consultou: Olhando objetivos e reservas")).toBeVisible()
    await expect(page.getByText('Criar o objetivo "Viagem para Lisboa"')).toBeVisible()

    // Confirmar chama a API de verdade: o objetivo passa a existir.
    await page.getByRole("button", { name: "Confirmar" }).click()
    await expect(page.getByText("Feito", { exact: true })).toBeVisible()
    expect(sql(`SELECT count(*) FROM "Goal" WHERE "userId" = ${q(account.id)} AND name = 'Viagem para Lisboa'`)).toBe("1")
    expect(sql(`SELECT status FROM "AssistantAction" WHERE id = ${q(actionId)}`)).toBe("CONFIRMED")
  })

  test("erro do provedor aparece na conversa", async ({ page, request }) => {
    const account = await createAccount(request)
    seedConnection(account.id)
    await login(page, account)
    await mockSse(page, [{ type: "error", code: "INVALID_KEY", message: "A chave do Claude foi recusada." }])

    await page.goto("/assistant")
    await page.getByRole("button", { name: "Como estou esse mês?" }).click()
    await expect(page.getByText("A chave do Claude foi recusada.")).toBeVisible()
    // A mensagem fica na tela para tentar de novo.
    await expect(page.getByText("Como estou esse mês?").last()).toBeVisible()
  })

  test("tela apagou no meio: a resposta que o servidor terminou aparece ao voltar", async ({ page, request }) => {
    const account = await createAccount(request)
    seedConnection(account.id)
    await login(page, account)
    // Conexão cortada: o stream acaba sem "done".
    await mockSse(page, [
      { type: "conversation", id: "conv-queda", title: null },
      { type: "text", delta: "Você gastou" },
    ])
    const question = "Quanto gastei com mercado?"
    let reads = 0
    await page.route(`${API_URL}/assistant/conversations/conv-queda`, (route) => {
      reads += 1
      // Primeiro a rede ainda não voltou, depois o servidor segue respondendo.
      if (reads === 1) return route.abort()
      const ready = reads > 2
      const at = new Date().toISOString()
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({
          id: "conv-queda", title: null, provider: "ANTHROPIC", model: "claude-opus-5-5", updatedAt: at, canContinue: true, actions: [],
          pendingMessage: ready ? null : question,
          transcript: ready
            ? [
                { id: "u1", role: "user", text: question, at },
                { id: "a1", role: "assistant", text: "Você gastou R$ 820 com mercado.", stop: "end", at },
              ]
            : [],
        }),
      })
    })

    await page.goto("/assistant")
    await page.getByLabel("Mensagem para o assistente").fill(question)
    await page.getByRole("button", { name: "Enviar" }).click()

    await expect(page.getByText("Você gastou R$ 820 com mercado.")).toBeVisible()
    await expect(page.getByText(question)).toHaveCount(1)

    // O iPhone descartou o app: reabre na mesma conversa; muito depois, em uma nova.
    await page.reload()
    await expect(page.getByText("Você gastou R$ 820 com mercado.")).toBeVisible()
    await page.addInitScript(() => {
      for (const key of Object.keys(localStorage).filter((k) => k.startsWith("dominio:assistant-last:"))) {
        localStorage.setItem(key, JSON.stringify({ id: "conv-queda", at: 0 }))
      }
    })
    await page.reload()
    await expect(page.getByText("Conversa nova")).toBeVisible()
    await expect(page.getByText("Você gastou R$ 820 com mercado.")).toHaveCount(0)
    await expect(page.getByText(/Failed to fetch|Load failed|A resposta não chegou/)).toHaveCount(0)
  })

  test("teclado do celular: o campo fica colado no teclado e não dá zoom", async ({ page, request }) => {
    const account = await createAccount(request)
    seedConnection(account.id)
    await login(page, account)
    await page.goto("/assistant")
    const field = page.getByLabel("Mensagem para o assistente")
    await field.click()
    // Com menos de 16px o iOS dá zoom ao focar.
    expect(await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16)

    // Teclado do iOS: a janela continua igual, só a área visível encolhe.
    const setVisibleHeight = (height: number) =>
      page.evaluate((h) => {
        Object.defineProperty(window.visualViewport!, "height", { configurable: true, get: () => h })
        window.visualViewport!.dispatchEvent(new Event("resize"))
      }, height)
    const formBottom = () => page.locator("form", { has: field }).evaluate((el) => el.getBoundingClientRect().bottom)
    const before = await formBottom()

    await setVisibleHeight(500)
    await expect.poll(formBottom).toBeLessThanOrEqual(500)
    expect(await formBottom()).toBeGreaterThan(440)
    await expect(field).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)

    await setVisibleHeight(844)
    await expect.poll(formBottom).toBeCloseTo(before, 0)
  })
})

test.describe("Conectar outras IAs (MCP)", () => {
  test("pedido OAuth: quem não entrou faz login, aprova e volta para o cliente com o código", async ({ page, request }) => {
    const account = await createAccount(request)
    const client = await (
      await request.post(`${API_URL}/register`, {
        data: { client_name: "Claude", redirect_uris: ["https://claude.ai/api/mcp/auth_callback"], token_endpoint_auth_method: "none" },
      })
    ).json()
    const authorize = await request.get(
      `${API_URL}/authorize?response_type=code&client_id=${client.client_id}&redirect_uri=${encodeURIComponent("https://claude.ai/api/mcp/auth_callback")}&code_challenge=${"a".repeat(43)}&code_challenge_method=S256&state=st123`,
      { maxRedirects: 0 },
    )
    expect(authorize.status()).toBe(302)
    const consentUrl = new URL(authorize.headers()["location"])
    expect(consentUrl.pathname).toBe("/conectar-ia")

    await page.route("https://claude.ai/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<p>voltou</p>" }))
    await page.goto(consentUrl.pathname + consentUrl.search)
    // Sem sessão: login e volta para a aprovação.
    await page.waitForURL(/\/login/)
    await page.getByLabel("Email").fill(account.email)
    await page.getByRole("textbox", { name: /^Senha/ }).fill(account.password)
    await page.getByRole("button", { name: "Entrar" }).click()

    await expect(page.getByRole("heading", { name: "Claude quer acessar o seu Destinne" })).toBeVisible()
    await expect(page.getByText("claude.ai", { exact: true })).toBeVisible()
    await page.getByRole("switch", { name: "Permitir registrar e classificar" }).click()
    await page.getByRole("button", { name: "Permitir acesso" }).click()

    await page.waitForURL(/claude\.ai/)
    const back = new URL(page.url())
    expect(back.searchParams.get("state")).toBe("st123")
    expect(back.searchParams.get("code")).toMatch(/^dmn_code_/)
    expect(sql(`SELECT "grantedScopes"::text FROM "McpAuthRequest" WHERE id = ${q(consentUrl.searchParams.get("pedido")!)}`)).toBe("{dominio:read,dominio:write}")
  })

  test("token pessoal: cria, mostra o comando uma vez e desliga", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.goto("/settings#settings-mcp")

    await expect(page.getByRole("heading", { name: "Conectar outras IAs" })).toBeVisible()
    await expect(page.getByText(`${API_URL}/mcp`, { exact: true })).toBeVisible()
    await page.getByText("Claude Code, Cursor, VS Code: criar um token").click()
    await page.getByLabel("Nome do acesso").fill("Claude Code no notebook")
    await page.getByRole("button", { name: "Criar token" }).click()

    await expect(page.getByText(/claude mcp add --transport http destinne .* --header "Authorization: Bearer dmn_pat_/)).toBeVisible()
    await expect(page.getByText("Claude Code no notebook")).toBeVisible()
    await expect(page.getByText(/só leitura · ainda não usado · vence em/)).toBeVisible()

    page.once("dialog", (dialog) => void dialog.accept())
    await page.getByRole("button", { name: "Desligar o acesso Claude Code no notebook" }).click()
    await expect(page.getByRole("button", { name: "Desligar o acesso Claude Code no notebook" })).toHaveCount(0)
    expect(sql(`SELECT count(*) FROM "McpToken" WHERE "ownerId" = ${q(account.id)} AND "revokedAt" IS NULL`)).toBe("0")
  })
})
