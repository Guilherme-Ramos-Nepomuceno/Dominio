// Compara dois prints pixel a pixel dentro do Chromium (canvas), sem
// dependência nova. Grava uma máscara PNG com o que mudou em vermelho.
import fs from "node:fs"

// Diferença por pixel (soma dos 3 canais) acima disso conta como mudança: o
// JPEG gera ruído pequeno em volta de texto e bordas.
const PIXEL_THRESHOLD = 60
// Menos pixels que isso mudando é ruído (antialias, cursor).
const MIN_CHANGED_PIXELS = 40

export async function compareImages(page, currentFile, beforeFile, maskFile) {
  const current = fs.readFileSync(currentFile)
  const before = fs.readFileSync(beforeFile)
  if (current.equals(before)) return { changed: false, ratio: 0 }

  const result = await page.evaluate(
    async ({ a, b, threshold }) => {
      const load = (src) =>
        new Promise((resolve, reject) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.onerror = reject
          img.src = src
        })
      const [ia, ib] = await Promise.all([load(`data:image/jpeg;base64,${a}`), load(`data:image/jpeg;base64,${b}`)])
      const w = Math.max(ia.width, ib.width)
      const h = Math.max(ia.height, ib.height)
      const pixels = (img) => {
        const canvas = new OffscreenCanvas(w, h)
        const ctx = canvas.getContext("2d")
        ctx.fillStyle = "#ff00ff"
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, w, h).data
      }
      const da = pixels(ia)
      const db = pixels(ib)
      const mask = new OffscreenCanvas(w, h)
      const mctx = mask.getContext("2d")
      const md = mctx.createImageData(w, h)
      let changed = 0
      let minX = w, minY = h, maxX = -1, maxY = -1
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])
        if (d > threshold) {
          changed++
          const p = i / 4, x = p % w, y = (p - x) / w
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
          md.data[i] = 255
          md.data[i + 1] = 30
          md.data[i + 2] = 90
          md.data[i + 3] = 210
        }
      }
      mctx.putImageData(md, 0, 0)
      const bytes = new Uint8Array(await (await mask.convertToBlob({ type: "image/png" })).arrayBuffer())
      let binary = ""
      for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      const box = maxX < 0 ? null : { x: minX / w, y: minY / h, w: (maxX - minX + 1) / w, h: (maxY - minY + 1) / h }
      return { changed, total: w * h, box, sizeChanged: ia.width !== ib.width || ia.height !== ib.height, mask: btoa(binary) }
    },
    { a: current.toString("base64"), b: before.toString("base64"), threshold: PIXEL_THRESHOLD },
  )

  const changed = result.sizeChanged || result.changed >= MIN_CHANGED_PIXELS
  if (changed) fs.writeFileSync(maskFile, Buffer.from(result.mask, "base64"))
  // box: retângulo que envolve tudo o que mudou, em fração da imagem (0 a 1).
  return { changed, ratio: result.changed / result.total, box: result.box }
}
