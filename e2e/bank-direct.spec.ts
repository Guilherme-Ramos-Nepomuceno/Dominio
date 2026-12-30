import { expect, test } from "@playwright/test"
import { createAccount, login } from "./support/accounts"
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
})
