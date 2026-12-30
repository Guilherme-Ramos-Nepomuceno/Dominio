import { expect, test } from "@playwright/test"
import { apiPost, createAccount, login } from "./support/accounts"
import { q, sql } from "./support/db"

// PRD-002, seção 5.10: conexão direta "em breve" e o caminho de hoje (credencial própria).
test.describe("Banco sem conexão", () => {
  test("Me avise quando chegar fica guardado na conta", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.goto("/bank-sync")

    await expect(page.getByRole("heading", { name: "Conexão direta com o seu banco" })).toBeVisible()
    await page.getByRole("button", { name: "Me avise quando chegar" }).click()
    await expect(page.getByRole("button", { name: "Vamos te avisar" })).toBeDisabled()
    expect(sql(`SELECT "bankDirectInterestAt" IS NOT NULL FROM "User" WHERE id = ${q(account.id)}`)).toBe("t")

    // Vale em qualquer aparelho: vem da conta, não do navegador.
    await page.reload()
    await expect(page.getByRole("button", { name: "Vamos te avisar" })).toBeVisible()
  })

  test("o caminho da credencial própria continua disponível", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.goto("/bank-sync")

    await expect(page.getByRole("heading", { name: "Já tem conta na Pluggy ou quer criar uma?" })).toBeVisible()
    await expect(page.getByLabel("clientId da Pluggy")).toHaveCount(0)

    await page.getByRole("button", { name: "Conectar com minha credencial" }).click()
    await expect(page.getByRole("list", { name: "Como funciona" })).toContainText("Pluggy Passport")
    await expect(page.getByLabel("clientId da Pluggy")).toBeVisible()
    const connect = page.getByRole("button", { name: "Conectar banco" })
    await expect(connect).toBeDisabled()

    // Só as chaves não bastam: o banco entra pelo itemId.
    await page.getByLabel("clientId da Pluggy").fill("1a2b3c4d-1a2b-4c3d-8e9f-1a2b3c4d5e6f")
    await page.getByLabel("clientSecret da Pluggy").fill("AbCdEfGhIjKlMnOpQrStUvWxYz0123456789")
    await expect(connect).toBeDisabled()
    await page.getByLabel("itemId do banco na Pluggy").fill("9f8e7d6c-1a2b-4c3d-8e9f-1a2b3c4d5e6f")
    await expect(connect).toBeEnabled()
  })
  test("chaves salvas sem banco pedem o banco, em vez de dizer que está em dia", async ({ page, request }) => {
    const account = await createAccount(request)
    sql(`INSERT INTO "PluggyConnection" (id, "userId", "clientIdCiphertext", "clientSecretCiphertext", "updatedAt") VALUES (${q(`e2e-${account.id}`)}, ${q(account.id)}, 'x', 'x', now())`)
    await login(page, account)
    await page.goto("/bank-sync")

    await expect(page.getByText("Falta conectar o banco")).toBeVisible()
    await expect(page.getByText("Extrato em dia")).toHaveCount(0)
    await expect(page.getByLabel("itemId do banco na Pluggy")).toBeVisible()
  })

  // A Pluggy não existe no teste: as contas do banco e a ligação são respondidas aqui.
  test("cadastra o cartão já preenchido com os dados do banco e liga a conta", async ({ page, request }) => {
    const account = await createAccount(request)
    // Cartão combinado que já existe no app: a API o reconhece na conta corrente.
    const existing = await apiPost<{ id: string }>(request, account.token, "/cards", { name: "Inter Gold", bankName: "inter", lastDigits: "3456", hasCredit: true, hasDebit: true, color: "#FF7A00" })
    const id = `e2e-${account.id}`
    sql(`INSERT INTO "PluggyConnection" (id, "userId", "clientIdCiphertext", "clientSecretCiphertext", "updatedAt") VALUES (${q(id)}, ${q(account.id)}, 'x', 'x', now());
      INSERT INTO "PluggyItem" (id, "connectionId", "pluggyItemId") VALUES (${q(id)}, ${q(id)}, ${q(id)})`)

    const base = { balance: 0, matchedCardId: null }
    await page.route(`**/pluggy/items/${id}/accounts`, (route) =>
      route.fulfill({
        json: [
          { ...base, id: "acc-credit", name: "Ultravioleta", type: "CREDIT", subtype: "CREDIT_CARD", suggestion: { name: "Ultravioleta", bankName: "nubank", lastDigits: "4321", kind: "CARD", hasCredit: true, hasDebit: false, limit: 5000, closingDate: null, dueDate: 10 } },
          { ...base, id: "acc-bank", matchedCardId: existing.id, name: "Conta", type: "BANK", subtype: "CHECKING_ACCOUNT", suggestion: { name: "Conta Inter", bankName: "inter", lastDigits: "3456", kind: "CHECKING", hasCredit: false, hasDebit: true, limit: null, closingDate: null, dueDate: null } },
        ],
      }),
    )
    const mapped: unknown[] = []
    await page.route(`**/pluggy/items/${id}/accounts/map`, (route) => {
      if (route.request().method() === "POST") mapped.push(route.request().postDataJSON())
      return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } })
    })

    await login(page, account)
    await page.goto("/bank-sync")
    await page.getByRole("button", { name: /Toque para cadastrar as contas/ }).click()
    await expect(page.getByText(/Cartão de crédito · final 4321 · limite R\$\s5\.000,00 · vence dia 10/)).toBeVisible()

    await page.getByRole("button", { name: "Cadastrar cartão" }).click()
    await expect(page.getByRole("textbox", { name: "Nome" })).toHaveValue("Ultravioleta")
    await expect(page.getByText("Ele não informou o dia de fechamento: complete o que souber.")).toBeVisible()
    await expect(page.getByLabel("Dia de fechamento")).toHaveValue("")
    await expect(page.getByLabel("Dia de vencimento")).toHaveValue("10")
    await page.getByRole("button", { name: "Adicionar cartão" }).click()

    await expect.poll(() => mapped.length).toBe(1)
    const card = sql(`SELECT id, name, "lastDigits", "limit", "closingDate", "dueDate" FROM "Card" WHERE "userId" = ${q(account.id)} AND "bankName" = 'nubank'`).split("|")
    // Fechamento em branco: a API usa o dia comum do banco.
    expect(card.slice(1)).toEqual(["Ultravioleta", "4321", "5000.00", "3", "10"])
    expect(mapped[0]).toMatchObject({ pluggyAccountId: "acc-credit", cardId: card[0] })

    // O cartão reconhecido já vem escolhido, e o lado sai do tipo da conta.
    await expect(page.getByText("Parece ser Inter Gold, que você já tem no app.")).toBeVisible()
    await page.getByRole("listitem").filter({ hasText: "Conta Inter" }).getByRole("button", { name: "Ligar", exact: true }).last().click()
    await expect.poll(() => mapped.length).toBe(2)
    expect(mapped[1]).toMatchObject({ pluggyAccountId: "acc-bank", cardId: existing.id, paymentMethod: "DEBIT" })
  })
})
