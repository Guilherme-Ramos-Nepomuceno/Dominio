// Quadro das telas: tira print de todas as telas do app (celular e desktop,
// claro e escuro) no modo demo, compara com a última versão aceita e gera um
// quadro em .telas/index.html para ver tudo sem abrir o app.
//
//   npm run telas                    captura tudo, compara e abre o quadro
//   npm run telas -- --so=cards,goal recaptura só as telas cujo id contém um dos termos
//   npm run telas -- --variante=celular  só as variantes cujo nome contém o termo
//                                    (celular-claro, celular-escuro, desktop-claro, desktop-escuro)
//   npm run telas -- --sem-abrir     não abre o navegador no fim
//   npm run telas:aceitar            a captura atual vira a base de comparação
//
// Precisa do front (TELAS_URL, padrão http://localhost:3001) e da API
// (TELAS_API_URL, padrão http://localhost:3333) no ar, como no `npm run dev`.
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { chromium } from "@playwright/test"
import { PAGES, SCENES, SECTIONS, discoverRoutes } from "./telas/catalogo.mjs"
import { compareImages } from "./telas/comparar.mjs"

const ROOT = process.cwd()
const DIR = path.join(ROOT, ".telas")
const CURRENT = path.join(DIR, "atual")
const BASE = path.join(DIR, "base")
const DIFF = path.join(DIR, "diff")
const WEB = (process.env.TELAS_URL ?? "http://localhost:3001").replace(/\/$/, "")
const API = (process.env.TELAS_API_URL ?? "http://localhost:3333").replace(/\/$/, "")

const DEVICES = {
  celular: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
}
const THEMES = { claro: "light", escuro: "dark" }
const GUIDE_DONE = Object.fromEntries(["plan", "home", "week", "inbox"].map((tour) => [tour, { acked: [], done: true, skipped: false }]))
const VARIANTS = Object.keys(DEVICES).flatMap((device) => Object.keys(THEMES).map((theme) => ({ device, theme, key: `${device}-${theme}` })))

const args = process.argv.slice(2)
const flag = (name) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`))
const only = flag("so")?.split("=")[1]?.split(",").map((s) => s.trim()).filter(Boolean)
const onlyVariants = flag("variante")?.split("=")[1]?.split(",").map((s) => s.trim()).filter(Boolean)

const readJson = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback)
const shotName = (id, v) => `${id}--${v.device}--${v.theme}.jpg`

// ---------------------------------------------------------------- sessão demo

// O demo tem limite de 5 por hora por IP: a sessão fica guardada e é
// reaproveitada enquanto o token vale (24 h).
async function demoSession() {
  const file = path.join(DIR, "sessao.json")
  const saved = readJson(file, null)
  if (saved?.token) {
    const me = await fetch(`${API}/users/me`, { headers: { Authorization: `Bearer ${saved.token}` } }).catch(() => null)
    if (me?.ok) return saved
  }
  const response = await fetch(`${API}/auth/demo`, { method: "POST" }).catch(() => null)
  if (!response) throw new Error(`A API não respondeu em ${API}. Ela está no ar?`)
  if (response.status === 429) throw new Error("A API recusou um demo novo (limite de 5 por hora). Tente de novo mais tarde ou reinicie a API local.")
  if (!response.ok) throw new Error(`POST /auth/demo falhou: ${response.status} ${await response.text()}`)
  const session = await response.json()
  fs.writeFileSync(file, JSON.stringify(session))
  return session
}

async function assertDestinne() {
  const html = await fetch(WEB).then((r) => r.text()).catch(() => "")
  // Outra app (o Rumo costuma usar 3100/3101) pode estar na porta.
  if (!html.includes("Destinne")) throw new Error(`${WEB} não parece ser o Destinne. Confira a porta (TELAS_URL).`)
}

// ---------------------------------------------------------------- captura

// Alvo: { role, name } | { css } | { text }, com opções:
//   in: outro alvo que contém este   visible: só o que está visível
//   level: nível do heading          noText: só elemento sem texto (botão de ícone)
function locate(scope, target) {
  const root = target.in ? locate(scope, target.in) : scope
  let loc
  if (target.css) loc = root.locator(target.css)
  else if (target.text) loc = root.getByText(target.text, { exact: !!target.exact })
  else loc = root.getByRole(target.role ?? "button", { name: target.name, exact: !!target.exact, ...(target.level ? { level: target.level } : {}) })
  if (target.visible) loc = loc.filter({ visible: true })
  if (target.noText) loc = loc.filter({ hasNotText: /\S/ })
  return loc.first()
}

// Pronta = nenhuma requisição em andamento por 400 ms (teto de 8 s). O
// "networkidle" do Playwright esperava o teto inteiro em telas com conexão
// longa aberta.
function trackRequests(page) {
  const inFlight = new Set()
  page.on("request", (r) => inFlight.add(r))
  page.on("requestfinished", (r) => inFlight.delete(r))
  page.on("requestfailed", (r) => inFlight.delete(r))
  page.inFlight = inFlight
}

async function settle(page) {
  await page.waitForLoadState("load", { timeout: 20_000 }).catch(() => {})
  const until = Date.now() + 8_000
  let quietSince = Date.now()
  while (Date.now() < until) {
    if (page.inFlight.size) quietSince = Date.now()
    else if (Date.now() - quietSince >= 400) break
    await page.waitForTimeout(100)
  }
  await page.evaluate(() => document.fonts?.ready).catch(() => {})
  await page.waitForTimeout(300)
}

async function runSteps(page, steps) {
  for (const [action, value] of steps) {
    if (action === "click") await locate(page, value).click({ timeout: 8_000 })
    else if (action === "press") await page.keyboard.press(value)
    else if (action === "wait") await page.waitForTimeout(value)
  }
}

// Página inteira: a janela vira da altura da página, então o que é fixo no
// rodapé (barra de navegação) aparece no rodapé. Cena: só a janela.
async function shoot(page, file, { full, viewport }) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => {})
  let height = viewport.height
  if (full) {
    height = Math.max(viewport.height, await page.evaluate(() => document.documentElement.scrollHeight))
    await page.setViewportSize({ width: viewport.width, height })
    await page.waitForTimeout(300)
  }
  await page.screenshot({ path: file, type: "jpeg", quality: 80, animations: "disabled", caret: "hide" })
  if (full) await page.setViewportSize(viewport)
  return { width: viewport.width, height }
}

async function captureVariant(browser, variant, items, session) {
  const results = {}
  const device = DEVICES[variant.device]
  const theme = THEMES[variant.theme]
  const make = async (withSession) => {
    const context = await browser.newContext({ ...device, locale: "pt-BR", timezoneId: "America/Sao_Paulo", colorScheme: theme, reducedMotion: "reduce" })
    await context.addInitScript(
      ({ theme, session }) => {
        localStorage.setItem("finance-app-theme", theme)
        if (session) {
          localStorage.setItem("finance-token", session.token)
          localStorage.setItem("finance-user-session", JSON.stringify(session.user))
        }
      },
      { theme, session: withSession ? session : null },
    )
    // Guia (coachmarks) fixo por captura, sem gravar na API: as 4 variantes
    // usam a mesma conta em paralelo e o guia aparece conforme a ordem das
    // visitas. Padrão: tudo visto. Cena com `guide` mostra o tour dela.
    const lane = { guide: GUIDE_DONE }
    await context.route(`${API}/guide*`, (route) => route.fulfill({ json: lane.guide }))
    // Cena com `mock` ({ "/rota": resposta }): estado que o demo não tem.
    await context.route(
      (url) => url.href.startsWith(API) && !!lane.mock?.[url.pathname],
      (route) => (route.request().method() === "GET" ? route.fulfill({ json: lane.mock[new URL(route.request().url()).pathname] }) : route.fallback()),
    )
    const page = await context.newPage()
    page.lane = lane
    trackRequests(page)
    page.errors = []
    page.on("console", (m) => {
      if (m.type() !== "error") return
      // "Failed to load resource" sozinho não diz qual: junta a URL.
      const url = m.location()?.url
      const text = m.text().startsWith("Failed to load resource") && url ? `${m.text()} ${url.replace(API, "API")}` : m.text()
      page.errors.push(text.slice(0, 300))
    })
    page.on("pageerror", (e) => page.errors.push(String(e.message).slice(0, 300)))
    return { context, page }
  }
  const lanes = { public: await make(false), app: await make(true) }

  for (const item of items) {
    if (item.only && item.only !== variant.device) continue
    const { page } = item.public ? lanes.public : lanes.app
    page.errors = []
    page.lane.guide = item.guide ?? GUIDE_DONE
    page.lane.mock = item.mock
    const file = shotName(item.id, variant)
    const entry = { file }
    try {
      if (item.resolve) {
        await page.goto(WEB + item.resolve.from)
        await settle(page)
        await locate(page, item.resolve.click).click({ timeout: 8_000 })
        await page.waitForURL((url) => url.pathname !== item.resolve.from, { timeout: 15_000 })
      } else {
        await page.goto(WEB + (item.path ?? item.route))
      }
      await settle(page)
      if (item.steps) {
        await runSteps(page, Array.isArray(item.steps) ? item.steps : item.steps[variant.device])
        await settle(page)
      }
      Object.assign(entry, await shoot(page, path.join(CURRENT, file), { full: !item.steps, viewport: device.viewport }))
      entry.finalPath = new URL(page.url()).pathname + new URL(page.url()).search
      const expected = (item.path ?? item.route).split("?")[0]
      if (!item.public && !item.resolve && entry.finalPath.split("?")[0] !== expected) page.errors.push(`Redirecionou para ${entry.finalPath}`)
    } catch (error) {
      entry.failed = String(error.message).split("\n")[0].slice(0, 240)
      delete entry.file
    }
    entry.errors = [...new Set(page.errors)]
    results[item.id] = entry
    process.stdout.write(entry.failed ? "x" : entry.errors.length ? "!" : ".")
  }
  await lanes.public.context.close()
  await lanes.app.context.close()
  return results
}

// ---------------------------------------------------------------- catálogo

function buildItems() {
  const known = new Map(PAGES.map((p) => [p.route.split("?")[0], p]))
  const items = PAGES.filter((p) => !p.skip).map((p) => ({ ...p, kind: "tela" }))
  const skipped = PAGES.filter((p) => p.skip).map((p) => ({ id: p.id, title: p.title, route: p.route, reason: p.skip }))
  for (const route of discoverRoutes(path.join(ROOT, "app"))) {
    if (known.has(route)) continue
    if (route.includes("[")) skipped.push({ id: route, title: route, route, reason: "rota dinâmica sem receita em scripts/telas/catalogo.mjs" })
    else items.push({ id: route.slice(1).replace(/\//g, "-") || "raiz", route, title: route, section: "Sem seção", kind: "tela" })
  }
  for (const scene of SCENES) {
    if (scene.skip) skipped.push({ id: scene.id, title: scene.title, route: scene.route, reason: scene.skip })
    else items.push({ ...scene, kind: "cena" })
  }
  return { items, skipped }
}

// ---------------------------------------------------------------- comparação e quadro

async function compareAll(browser, manifest) {
  fs.rmSync(DIFF, { recursive: true, force: true })
  fs.mkdirSync(DIFF, { recursive: true })
  const base = readJson(path.join(BASE, "manifest.json"), null)
  const page = await browser.newPage()
  await page.setContent("<html><body></body></html>")
  for (const screen of manifest.screens) {
    for (const [key, entry] of Object.entries(screen.variants)) {
      if (!entry.file) continue
      const before = base?.screens.find((s) => s.id === screen.id)?.variants[key]
      const beforeFile = before?.file && path.join(BASE, before.file)
      if (!beforeFile || !fs.existsSync(beforeFile)) {
        entry.status = base ? "nova" : "igual"
        continue
      }
      const maskName = entry.file.replace(/\.jpg$/, ".png")
      const result = await compareImages(page, path.join(CURRENT, entry.file), beforeFile, path.join(DIFF, maskName))
      entry.status = result.changed ? "mudou" : "igual"
      entry.ratio = result.ratio
      entry.before = { file: before.file, width: before.width, height: before.height }
      if (result.changed) {
        entry.mask = maskName
        entry.box = result.box
      }
    }
  }
  await page.close()
  const removed = base ? base.screens.filter((s) => !manifest.screens.some((c) => c.id === s.id)).map((s) => ({ id: s.id, title: s.title })) : []
  return { hasBase: !!base, baseCapturedAt: base?.capturedAt ?? null, removed }
}

function writeBoard(manifest, comparison) {
  const template = fs.readFileSync(path.join(ROOT, "scripts", "telas", "quadro.html"), "utf8")
  const data = { ...manifest, ...comparison, sections: SECTIONS, variants: VARIANTS.map((v) => v.key) }
  // "<" escapado: os textos vêm do app e de mensagens de erro.
  const json = JSON.stringify(data).replace(/</g, "\\u003c")
  fs.writeFileSync(path.join(DIR, "index.html"), template.replace("/*__DADOS__*/null", json))
}

function openBoard() {
  const file = path.join(DIR, "index.html")
  if (process.platform === "win32") spawnSync("cmd", ["/c", "start", "", file], { stdio: "ignore" })
  else spawnSync(process.platform === "darwin" ? "open" : "xdg-open", [file], { stdio: "ignore" })
}

function gitInfo() {
  const rev = spawnSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).stdout.trim()
  const branch = spawnSync("git", ["branch", "--show-current"], { encoding: "utf8" }).stdout.trim()
  const dirty = spawnSync("git", ["status", "--porcelain"], { encoding: "utf8" }).stdout.trim().length > 0
  return { rev, branch, dirty }
}

// ---------------------------------------------------------------- comandos

async function capture() {
  fs.mkdirSync(CURRENT, { recursive: true })
  await assertDestinne()
  const session = await demoSession()
  const { items, skipped } = buildItems()
  const selected = only ? items.filter((i) => only.some((term) => i.id.includes(term))) : items
  if (!selected.length) throw new Error(`Nenhuma tela com id contendo: ${only.join(", ")}`)

  const variants = onlyVariants ? VARIANTS.filter((v) => onlyVariants.some((term) => v.key.includes(term))) : VARIANTS
  if (!variants.length) throw new Error(`Nenhuma variante com: ${onlyVariants.join(", ")}`)

  // Recaptura parcial: o resto continua como estava na última captura.
  const partial = !!(only || onlyVariants)
  const previous = partial ? readJson(path.join(CURRENT, "manifest.json"), { screens: [] }) : { screens: [] }
  if (!partial) for (const f of fs.readdirSync(CURRENT)) fs.rmSync(path.join(CURRENT, f))

  console.log(`Capturando ${selected.length} telas × ${variants.length} variantes em ${WEB}`)
  const started = Date.now()
  const browser = await chromium.launch()
  const captured = await Promise.all(variants.map((v) => captureVariant(browser, v, selected, session)))
  const perVariant = Object.fromEntries(variants.map((v, i) => [v.key, captured[i]]))
  console.log(`\nCaptura em ${Math.round((Date.now() - started) / 1000)} s`)

  const screens = items.map((item) => {
    const old = previous.screens.find((s) => s.id === item.id)
    const isSelected = selected.includes(item)
    if (!isSelected && !old) return null
    const entries = {}
    for (const v of VARIANTS) {
      const entry = isSelected && perVariant[v.key] ? perVariant[v.key][item.id] : old?.variants[v.key]
      if (entry) entries[v.key] = { file: entry.file, width: entry.width, height: entry.height, finalPath: entry.finalPath, errors: entry.errors, failed: entry.failed }
    }
    return { id: item.id, title: item.title, section: item.section, kind: item.kind, route: item.path ?? item.route, variants: entries }
  }).filter(Boolean)

  const manifest = { capturedAt: new Date().toISOString(), web: WEB, git: gitInfo(), screens, skipped }
  fs.writeFileSync(path.join(CURRENT, "manifest.json"), JSON.stringify(manifest, null, 2))

  // Primeira vez: a captura já vira a base.
  if (!fs.existsSync(path.join(BASE, "manifest.json"))) fs.cpSync(CURRENT, BASE, { recursive: true })

  const comparison = await compareAll(browser, manifest)
  await browser.close()
  writeBoard(manifest, comparison)
  report(manifest, comparison)
}

function report(manifest, comparison) {
  const all = manifest.screens.flatMap((s) => Object.entries(s.variants).map(([key, v]) => ({ s, key, v })))
  const changed = all.filter((x) => x.v.status === "mudou" || x.v.status === "nova")
  const failed = all.filter((x) => x.v.failed)
  const withErrors = all.filter((x) => x.v.errors?.length)
  console.log(`\n${manifest.screens.length} telas · ${changed.length} variantes mudaram · ${failed.length} falharam · ${withErrors.length} com erro no console`)
  for (const x of changed) console.log(`  ${x.v.status.padEnd(6)} ${x.s.id} (${x.key})  .telas/atual/${x.v.file}`)
  for (const x of failed) console.log(`  falhou ${x.s.id} (${x.key}): ${x.v.failed}`)
  for (const r of comparison.removed) console.log(`  saiu   ${r.id}`)
  for (const s of manifest.skipped) console.log(`  fora   ${s.title} (${s.route}): ${s.reason}`)
  console.log(`\nQuadro: ${path.join(DIR, "index.html")}`)
  if (changed.length) console.log("Se as mudanças estão certas: npm run telas:aceitar")
}

async function rebuildBoard({ promote }) {
  if (!fs.existsSync(path.join(CURRENT, "manifest.json"))) throw new Error("Nada capturado ainda. Rode npm run telas.")
  if (promote) {
    fs.rmSync(BASE, { recursive: true, force: true })
    fs.cpSync(CURRENT, BASE, { recursive: true })
  }
  const manifest = readJson(path.join(CURRENT, "manifest.json"))
  const browser = await chromium.launch()
  const comparison = await compareAll(browser, manifest)
  await browser.close()
  writeBoard(manifest, comparison)
  if (promote) console.log("Captura atual aceita como base. Quadro atualizado.")
  else report(manifest, comparison)
}

//   aceitar  a captura atual vira a base
//   quadro   refaz comparação e quadro sem capturar (ex.: depois de mexer no quadro.html)
const command = args.find((a) => !a.startsWith("--")) ?? "capturar"
try {
  if (command === "aceitar") await rebuildBoard({ promote: true })
  else if (command === "quadro") await rebuildBoard({ promote: false })
  else await capture()
  if (!flag("sem-abrir") && command !== "aceitar") openBoard()
} catch (error) {
  console.error(`\n${error.message}`)
  process.exit(1)
}
