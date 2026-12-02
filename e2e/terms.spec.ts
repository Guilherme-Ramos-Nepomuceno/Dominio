import { expect, test } from "@playwright/test"
import { API_URL, createAccount, login, PASSWORD, uniqueEmail } from "./support/accounts"
import { q, sql } from "./support/db"

// PRD-002, seções 5.2, 5.3 e 5.7: termos, aceite e sessão revogável.
test.describe("Termos e sessão", () => {
  test("termos e política abrem sem login", async ({ page }) => {
    await page.goto("/privacidade")
    await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible()
    await expect(page.getByText(/CPF ou CNPJ/)).toBeVisible()

    await page.goto("/termos")
    await expect(page.getByRole("heading", { name: "Termos de uso" })).toBeVisible()
    await expect(page.getByText(/gratuito enquanto estiver em beta/)).toBeVisible()
  })

  test("sem marcar o aceite, o cadastro não sai", async ({ page }) => {
    const email = uniqueEmail("sem-aceite")
    await page.goto("/login")
    await page.getByRole("tab", { name: "Criar conta" }).click()
    await page.getByLabel("Nome").fill("Sem Aceite")
    await page.getByLabel("Email").fill(email)
    await page.getByRole("textbox", { name: /^Senha/ }).fill(PASSWORD)
    await page.getByRole("button", { name: "Criar conta" }).click()

    await expect(page.getByText("Para criar a conta, aceite os Termos de uso e a Política de privacidade.")).toBeVisible()
    expect(sql(`SELECT COUNT(*) FROM "User" WHERE email = ${q(email)}`)).toBe("0")
  })

  test("a API recusa cadastro sem aceite, e o cadastro com aceite grava versão e data", async ({ request }) => {
    const refused = await request.post(`${API_URL}/auth/register`, {
      data: { name: "X", email: uniqueEmail("api-sem-aceite"), password: PASSWORD },
    })
    expect(refused.status()).toBe(422)

    const account = await createAccount(request)
    expect(sql(`SELECT "termsVersion" IS NOT NULL AND "termsAcceptedAt" IS NOT NULL FROM "User" WHERE id = ${q(account.id)}`)).toBe("t")
  })

  test("conta antiga, sem aceite, só entra no app depois de aceitar", async ({ page, request }) => {
    const account = await createAccount(request)
    sql(`UPDATE "User" SET "termsVersion" = NULL, "termsAcceptedAt" = NULL WHERE id = ${q(account.id)}`)

    await login(page, account)
    await expect(page.getByRole("heading", { name: "Antes de continuar" })).toBeVisible()
    await page.getByRole("button", { name: "Li e aceito" }).click()

    await expect(page.getByRole("heading", { name: "Antes de continuar" })).toBeHidden()
    expect(sql(`SELECT "termsVersion" IS NOT NULL FROM "User" WHERE id = ${q(account.id)}`)).toBe("t")
  })

  test("Sair de todos os aparelhos derruba os tokens já emitidos", async ({ page, request }) => {
    const account = await createAccount(request)
    // Outro "aparelho": o token do cadastro continua valendo até aqui.
    const otherDevice = { Authorization: `Bearer ${account.token}` }
    expect((await request.get(`${API_URL}/users/me`, { headers: otherDevice })).status()).toBe(200)

    await login(page, account)
    await page.goto("/settings")
    await page.getByRole("button", { name: /Sair de todos os aparelhos/ }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Sair de todos" }).click()

    await page.waitForURL(/\/login$/)
    expect((await request.get(`${API_URL}/users/me`, { headers: otherDevice })).status()).toBe(401)
  })
})
