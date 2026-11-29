import { expect, test, type APIRequestContext } from "@playwright/test"
import { apiPost, createAccount, login } from "./support/accounts"
import { q, sql } from "./support/db"

// Casal montado pela API: A convida, B aceita, e A cria a conta do casal.
async function makeCouple(request: APIRequestContext) {
  const a = await createAccount(request, "Ana")
  const b = await createAccount(request, "Bruno")
  const invite = await apiPost<{ token: string }>(request, a.token, "/family/invites", {})
  await apiPost(request, b.token, `/family/invites/${invite.token}/accept`, {})
  const couple = await apiPost<{ id: string }>(request, a.token, "/family/couple-account", {})
  return { a, b, couple }
}

test.describe("Casal e LGPD (PRD-002, 5.5)", () => {
  test("abrir o convite não aceita nada: só o toque em Aceitar compartilha os dados", async ({ page, request }) => {
    const a = await createAccount(request, "Ana")
    const b = await createAccount(request, "Bruno")
    const invite = await apiPost<{ token: string }>(request, a.token, "/family/invites", {})

    await login(page, b)
    await page.goto(`/join/${invite.token}`)

    await expect(page.getByRole("heading", { name: "Entrar no casal?" })).toBeVisible()
    await expect(page.getByText(/passa a ver suas transações, cartões e reservas pessoais/)).toBeVisible()
    expect(sql(`SELECT COALESCE("familyId", 'nenhuma') FROM "User" WHERE id = ${q(b.id)}`)).toBe("nenhuma")

    await page.getByRole("button", { name: "Aceitar convite" }).click()
    await expect(page.getByRole("heading", { name: "Convite aceito" })).toBeVisible()
    expect(sql(`SELECT "familyId" FROM "User" WHERE id = ${q(b.id)}`)).toBe(
      sql(`SELECT "familyId" FROM "User" WHERE id = ${q(a.id)}`),
    )
  })

  test("sair do casal corta o acesso e deixa a conta do casal com quem fica", async ({ page, request }) => {
    const { a, b, couple } = await makeCouple(request)
    await login(page, a)
    await page.goto("/settings")

    await page.getByRole("button", { name: "Sair do casal" }).click()
    const dialog = page.getByRole("alertdialog")
    await expect(dialog).toContainText("A conta do casal fica com Bruno")
    await dialog.getByRole("button", { name: "Sair do casal" }).click()

    await expect(page.getByText("Você saiu do casal").first()).toBeVisible()
    expect(sql(`SELECT COALESCE("familyId", 'nenhuma') FROM "User" WHERE id = ${q(a.id)}`)).toBe("nenhuma")
    expect(sql(`SELECT "familyId" IS NOT NULL FROM "User" WHERE id = ${q(b.id)}`)).toBe("t")
    expect(sql(`SELECT COUNT(*) FROM "User" WHERE id = ${q(couple.id)}`)).toBe("1")

    // Bruno não lê mais os dados de Ana.
    const response = await request.get(`${process.env.E2E_API_URL ?? "http://localhost:3334"}/family/members/${a.id}/transactions`, {
      headers: { Authorization: `Bearer ${b.token}` },
    })
    expect(response.status()).toBe(403)
  })
})
