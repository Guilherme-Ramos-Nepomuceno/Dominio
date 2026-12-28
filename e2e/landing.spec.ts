import { expect, test } from "@playwright/test"
import { createAccount, login } from "./support/accounts"

// PRD-002, seção 5.11: página pública em "/", app em "/inicio".
test.describe("Página pública", () => {
  test("sai pronta do servidor, com a prévia do link (Open Graph)", async ({ request }) => {
    const html = await (await request.get("/")).text()
    expect(html).toContain("Seu mês no azul.")
    expect(html).toContain("Ver demo")
    expect(html).toContain("Gratuito durante o beta")
    expect(html).toMatch(/<meta property="og:title" content="Destinne · Seu mês no azul\."/)
    expect(html).toMatch(/<meta property="og:image" content="https?:\/\/[^"]+\/opengraph-image/)
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image"/>')

    const image = await request.get("/opengraph-image")
    expect(image.status()).toBe(200)
    expect(image.headers()["content-type"]).toContain("image/png")
  })

  test("Ver demo leva para o app com o casal fictício", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Ver demo" }).first().click()
    await page.waitForURL(/\/inicio$/)
    await expect(page.getByLabel("Modo demo")).toBeVisible()
  })

  test("Criar conta grátis abre o login direto no cadastro", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Criar conta grátis" }).first().click()
    await page.waitForURL(/\/login$/)
    await expect(page.getByRole("heading", { name: "Crie sua conta" })).toBeVisible()
  })

  test("quem está no demo continua vendo a página pública", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Ver demo" }).first().click()
    await page.waitForURL(/\/inicio$/)

    await page.goto("/")
    await expect(page.getByRole("heading", { name: "Seu mês no azul." })).toBeVisible()
    await expect(page.getByRole("link", { name: "Abrir o app" }).first()).toHaveAttribute("href", "/inicio")
  })

  test("logado que abre a raiz vai direto para o app, e o PWA instalado também", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)

    await page.goto("/")
    await page.waitForURL(/\/inicio$/)

    const manifest = await (await request.get("/manifest.webmanifest")).json()
    expect(manifest.start_url).toBe("/inicio")
  })
})
