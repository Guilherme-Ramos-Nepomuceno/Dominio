/* eslint-disable @next/next/no-img-element -- o ImageResponse (next/og) desenha a imagem a partir de <img> puro; next/image não funciona aqui. */
import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { BRAND_NAME, BRAND_SIGNATURE } from "@/lib/brand"

// Prévia do link (LinkedIn, WhatsApp, X): gerada no build (PRD-002, 5.11).
// Cores e ícone da marca (ADR-030) e um print real da Home do demo.
export const alt = `${BRAND_NAME} · ${BRAND_SIGNATURE} Planeje o mês, viva a semana e saiba para onde foi o dinheiro.`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image() {
    // Gerada no build (rota estática). Caminhos literais: com caminho montado
    // em variável, o Next empacota o projeto inteiro junto com o servidor.
    const [icon, home] = await Promise.all([
        readFile(join(process.cwd(), "public/brand/icon.svg"), "base64"),
        readFile(join(process.cwd(), "public/landing/home.jpg"), "base64"),
    ])
    const iconSrc = `data:image/svg+xml;base64,${icon}`
    const homeSrc = `data:image/jpeg;base64,${home}`
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    background: "linear-gradient(135deg, #1a2cc0 0%, #2340e8 55%, #3a56ff 100%)",
                    color: "#ffffff",
                    fontFamily: "sans-serif",
                }}
            >
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 80px", width: 700 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                        <img src={iconSrc} width={96} height={96} style={{ borderRadius: 22 }} alt="" />
                        <span style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>{BRAND_NAME.toLowerCase()}</span>
                    </div>
                    <div style={{ marginTop: 40, fontSize: 64, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1.05 }}>{BRAND_SIGNATURE}</div>
                    <div style={{ marginTop: 24, fontSize: 30, lineHeight: 1.35, color: "#dbe3ff" }}>
                        Planeje o mês, viva a semana e saiba para onde foi o dinheiro. Sozinho ou a dois.
                    </div>
                    <div
                        style={{
                            marginTop: 36,
                            display: "flex",
                            alignSelf: "flex-start",
                            padding: "10px 22px",
                            borderRadius: 999,
                            border: "2px solid rgba(255,255,255,0.5)",
                            fontSize: 24,
                            fontWeight: 600,
                        }}
                    >
                        Gratuito durante o beta
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "center", flex: 1, paddingTop: 70 }}>
                    <img
                        src={homeSrc}
                        width={340}
                        height={663}
                        style={{ borderRadius: 36, border: "6px solid rgba(255,255,255,0.85)", boxShadow: "0 30px 60px rgba(0,0,0,0.35)" }}
                        alt=""
                    />
                </div>
            </div>
        ),
        { ...size },
    )
}
