import { expect, test } from "@playwright/test"
import { API_URL, PASSWORD, uniqueEmail } from "./support/accounts"
import { q, sql } from "./support/db"

// PRD-002, seção 5.9: ver o app sem cadastro, com o casal fictício Ana e Bruno.
test.describe("Modo demo", () => {
  test("abre o app com dados de exemplo, sem pedir cadastro nem aceite", async ({ page, request }) => {
    await page.goto("/login")
    await page.getByRole("button", { name: "Ver demo com dados de exemplo" }).click()
    await page.waitForURL(/\/inicio$/)

    await expect(page.getByLabel("Modo demo")).toContainText("Você está no demo.")
    await expect(page.getByRole("heading", { name: "Antes de continuar" })).toHaveCount(0)

    const userId = await page.evaluate(() => JSON.parse(localStorage.getItem("finance-user-session") ?? "{}").id as string)
    expect(sql(`SELECT "isDemo" FROM "User" WHERE id = ${q(userId)}`)).toBe("t")
    expect(Number(sql(`SELECT COUNT(*) FROM "Transaction" WHERE "userId" = ${q(userId)}`))).toBeGreaterThan(50)
    expect(sql(`SELECT COUNT(*) FROM "MonthPlan" WHERE "userId" = ${q(userId)} AND status = 'CLOSED'`)).toBe("1")

    // A API bloqueia o que não faz sentido no demo, não só o front.
    const token = await page.evaluate(() => localStorage.getItem("finance-token"))
    const blocked = await request.put(`${API_URL}/users/me`, { data: { name: "Hacker" }, headers: { Authorization: `Bearer ${token}` } })
    expect(blocked.status()).toBe(403)
    // E não grava evento de uso de visitante.
    expect(sql(`SELECT COUNT(*) FROM "ProductEvent" WHERE "userId" = ${q(userId)}`)).toBe("0")

    await page.goto("/bank-sync")
    await expect(page.getByRole("heading", { name: "No demo, a conexão com o banco fica desligada" })).toBeVisible()
  })

  test("Criar minha conta sai do demo, abre o cadastro e conta a conversão", async ({ page }) => {
    await page.goto("/login")
    await page.getByRole("button", { name: "Ver demo com dados de exemplo" }).click()
    await page.waitForURL(/\/inicio$/)

    await page.getByLabel("Modo demo").getByRole("button", { name: "Criar minha conta" }).click()
    await page.waitForURL(/\/login$/)
    await expect(page.getByRole("heading", { name: "Crie sua conta" })).toBeVisible()

    const email = uniqueEmail("veio-do-demo")
    await page.getByLabel("Nome").fill("Veio do Demo")
    await page.getByLabel("Email").fill(email)
    await page.getByRole("textbox", { name: /^Senha/ }).fill(PASSWORD)
    await page.getByLabel("Li e aceito os Termos de uso e a Política de privacidade").check()
    await page.getByRole("button", { name: "Criar conta" }).click()
    await page.waitForURL(/\/plan/)

    await expect
      .poll(() => sql(`SELECT COUNT(*) FROM "ProductEvent" e JOIN "User" u ON u.id = e."userId" WHERE u.email = ${q(email)} AND e.name = 'demo_converted'`))
      .toBe("1")
    expect(sql(`SELECT "isDemo" FROM "User" WHERE email = ${q(email)}`)).toBe("f")
  })
})
