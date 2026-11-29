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
    await expect(page.getByRole("list", { name: "Como funciona" })).toContainText("meu.pluggy.ai")
    await expect(page.getByLabel("clientId da Pluggy")).toBeVisible()
    await expect(page.getByRole("button", { name: "Conectar banco" })).toBeDisabled()
  })
})
