import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"
import { createAccount, login } from "./support/accounts"
import { q, sql } from "./support/db"

test.describe("Configurações", () => {
  test("liga a sincronização direta, que vem desligada e fica salva", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.goto("/settings")

    const toggle = page.getByRole("switch", { name: "Sincronização direta" })
    await expect(toggle).not.toBeChecked()

    await toggle.click()
    // O aviso aparece duas vezes no DOM (o toast e o anúncio para leitor de tela).
    await expect(page.getByText("Sincronização direta ligada").first()).toBeVisible()
    expect(sql(`SELECT "pluggyDirectSync" FROM "Setting" WHERE "userId" = ${q(account.id)}`)).toBe("t")

    await page.reload()
    await expect(page.getByRole("switch", { name: "Sincronização direta" })).toBeChecked()
  })
})

// PRD-002, seção 5.4: a pessoa exclui a própria conta pela tela, com a senha.
test.describe("Excluir minha conta", () => {
  test("senha errada não apaga nada", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.goto("/settings")

    await page.getByRole("button", { name: /Excluir minha conta/ }).click()
    const sheet = page.getByRole("dialog", { name: "Excluir minha conta" })
    await sheet.getByLabel("Digite sua senha para confirmar").fill("senha-errada")
    await sheet.getByRole("button", { name: "Excluir minha conta para sempre" }).click()

    await expect(sheet.getByRole("alert")).toHaveText("Senha incorreta")
    expect(sql(`SELECT COUNT(*) FROM "User" WHERE id = ${q(account.id)}`)).toBe("1")
  })

  test("com a senha certa, a conta some e o login deixa de funcionar", async ({ page, request }) => {
    const account = await createAccount(request)
    await login(page, account)
    await page.goto("/settings")

    await page.getByRole("button", { name: /Excluir minha conta/ }).click()
    const sheet = page.getByRole("dialog", { name: "Excluir minha conta" })
    await sheet.getByLabel("Digite sua senha para confirmar").fill(account.password)
    await sheet.getByRole("button", { name: "Excluir minha conta para sempre" }).click()

    await page.waitForURL(/\/login$/)
    expect(sql(`SELECT COUNT(*) FROM "User" WHERE id = ${q(account.id)}`)).toBe("0")
    expect(sql(`SELECT COUNT(*) FROM "Category" WHERE "userId" = ${q(account.id)}`)).toBe("0")

    await page.getByLabel("Email").fill(account.email)
    await page.getByRole("textbox", { name: /^Senha/ }).fill(account.password)
    await page.getByRole("button", { name: "Entrar" }).click()
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible()
  })
})

// PRD-002, seção 5.6: a pessoa baixa tudo o que é dela, sem segredo nenhum.
test("Baixar meus dados entrega um JSON da conta, sem senha nem credencial", async ({ page, request }) => {
  const account = await createAccount(request)
  await login(page, account)
  await page.goto("/settings")

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Baixar meus dados/ }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^destinne-dados-\d{4}-\d{2}-\d{2}\.json$/)

  const text = readFileSync(await download.path(), "utf8")
  const data = JSON.parse(text)
  expect(data.formato).toBe("destinne-export")
  expect(data.conta).toMatchObject({ id: account.id, email: account.email })
  expect(Array.isArray(data.categorias)).toBe(true)
  expect(text).not.toMatch(/passwordHash|Ciphertext|p256dh/)
})
