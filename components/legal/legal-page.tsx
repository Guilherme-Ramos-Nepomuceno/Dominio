import Link from "next/link"
import type { ReactNode } from "react"
import { BRAND_NAME } from "@/lib/brand"
import { CONTACT_EMAIL, TERMS_UPDATED_LABEL, TERMS_VERSION } from "@/lib/legal"

// Moldura das páginas legais: título, data da versão, texto corrido e
// navegação entre as duas. Página estática, sem login.
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
    return (
        <main className="min-h-screen bg-background px-4 py-10">
            <article className="mx-auto max-w-2xl">
                <Link href="/" className="text-sm font-semibold text-foreground">
                    {BRAND_NAME}
                </Link>
                <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-foreground">{title}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Versão de {TERMS_UPDATED_LABEL} ({TERMS_VERSION})
                </p>
                <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-foreground">{children}</div>
                <nav className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm text-muted-foreground">
                    <Link href="/termos" className="hover:text-foreground">
                        Termos de uso
                    </Link>
                    <Link href="/privacidade" className="hover:text-foreground">
                        Política de privacidade
                    </Link>
                </nav>
            </article>
        </main>
    )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {children}
        </section>
    )
}

export function LegalList({ items }: { items: ReactNode[] }) {
    return (
        <ul className="list-disc space-y-1.5 pl-5">
            {items.map((item, i) => (
                <li key={i}>{item}</li>
            ))}
        </ul>
    )
}

// Contato do encarregado: o e-mail, quando existir; até lá, um aviso honesto.
export function ContactLine() {
    if (CONTACT_EMAIL) {
        return (
            <p>
                Escreva para{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline underline-offset-4">
                    {CONTACT_EMAIL}
                </a>
                . Respondemos em até 15 dias.
            </p>
        )
    }
    return <p>O endereço de e-mail para esses pedidos será publicado aqui antes da abertura do Destinne ao público.</p>
}
