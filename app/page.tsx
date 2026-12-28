import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { BrandWordmark } from "@/components/brand/brand"
import { HeaderAction, HeroActions } from "@/components/landing/landing-actions"
import { RootEntryScript } from "@/components/landing/root-entry-script"
import { BRAND_NAME, BRAND_SIGNATURE } from "@/lib/brand"
import { CONTACT_EMAIL } from "@/lib/legal"
import homeShot from "@/public/landing/home.jpg"
import planShot from "@/public/landing/plan.jpg"
import weekShot from "@/public/landing/week.jpg"
import statsShot from "@/public/landing/stats.jpg"

// Página pública (PRD-002, seção 5.11): o produto para quem chega pelo
// LinkedIn. O app fica em /inicio. Uma frase da marca só (ADR-030): a
// assinatura no título; o resto é descrição do produto.
const DESCRIPTION =
    "Planeje o mês, acompanhe a semana e saiba para onde foi o dinheiro, sozinho ou a dois. Gratuito durante o beta."

export const metadata: Metadata = {
    title: `${BRAND_NAME} · ${BRAND_SIGNATURE}`,
    description: DESCRIPTION,
    alternates: { canonical: "/" },
    openGraph: {
        type: "website",
        locale: "pt_BR",
        siteName: BRAND_NAME,
        title: `${BRAND_NAME} · ${BRAND_SIGNATURE}`,
        description: DESCRIPTION,
        url: "/",
    },
    twitter: {
        card: "summary_large_image",
        title: `${BRAND_NAME} · ${BRAND_SIGNATURE}`,
        description: DESCRIPTION,
    },
}

const STEPS = [
    {
        title: "Planeje o mês",
        text: "Comece pela renda, separe o que é essencial, o estilo de vida e o futuro. O que sobra vira desejo ou reserva, e você sabe disso antes de gastar.",
        image: planShot,
        alt: "Tela Planejar do Destinne: novembro confirmado, com a sobra prevista e o quanto já foi gasto do plano.",
    },
    {
        title: "Viva a semana",
        text: "Todo dia o app diz quanto ainda dá para gastar até o fim da semana. Passou num dia? As próximas se ajustam sozinhas.",
        image: weekShot,
        alt: "Tela Minha semana: valor disponível até o fim da semana, valor por dia e os dias dentro do ideal.",
    },
    {
        title: "Saiba para onde foi",
        text: "No fim do mês, a Bússola mostra o que mudou em relação ao seu normal. Você fecha o mês e decide o destino da sobra.",
        image: statsShot,
        alt: "Tela Bússola: o que mudou no mês em relação à média dos meses anteriores e o extrato.",
    },
]

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
    return (
        <section aria-labelledby={id} className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{eyebrow}</p>
            <h2 id={id} className="font-display text-2xl font-semibold tracking-tight text-foreground text-balance sm:text-3xl">
                {title}
            </h2>
            <div className="space-y-3 text-[15px] leading-relaxed text-muted-foreground">{children}</div>
        </section>
    )
}

function Phone({ src, alt, priority = false }: { src: typeof homeShot; alt: string; priority?: boolean }) {
    return (
        <div className="overflow-hidden rounded-[2rem] border border-border bg-background shadow-sm">
            <Image src={src} alt={alt} priority={priority} sizes="(min-width: 768px) 320px, 80vw" className="h-auto w-full" />
        </div>
    )
}

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-background">
            <RootEntryScript />
            <header className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-4 sm:px-6">
                <Link href="/" aria-label={`${BRAND_NAME}, página inicial`}>
                    <BrandWordmark className="text-2xl" />
                </Link>
                <HeaderAction />
            </header>

            <main className="mx-auto max-w-5xl space-y-24 px-4 pb-16 sm:px-6">
                {/* Topo: a tese e o demo */}
                <section aria-labelledby="hero-title" className="grid items-center gap-10 pt-8 md:grid-cols-[1.1fr_0.9fr] md:pt-16">
                    <div className="space-y-6">
                        <span className="inline-flex items-center rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground">
                            Gratuito durante o beta
                        </span>
                        <h1 id="hero-title" className="font-display text-5xl font-bold tracking-tight text-foreground text-balance sm:text-6xl">
                            {BRAND_SIGNATURE}
                        </h1>
                        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty">
                            O Destinne não é só um lugar para anotar gastos. É um jeito de planejar o mês, viver a semana sabendo quanto ainda dá
                            para gastar e entender para onde foi o dinheiro, sozinho ou a dois.
                        </p>
                        <HeroActions />
                    </div>
                    <div className="mx-auto w-full max-w-[320px]">
                        <Phone
                            src={homeShot}
                            priority
                            alt="Tela inicial do Destinne: quanto dá para gastar hoje, o que sobra até o fim da semana e 13 semanas seguidas no azul."
                        />
                    </div>
                </section>

                {/* Como funciona */}
                <section aria-labelledby="how-title" className="space-y-10">
                    <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Como funciona</p>
                        <h2 id="how-title" className="font-display text-3xl font-semibold tracking-tight text-foreground text-balance">
                            Planejar, não só registrar
                        </h2>
                    </div>
                    <ol className="grid gap-12 md:grid-cols-3 md:gap-8">
                        {STEPS.map((step, i) => (
                            <li key={step.title} className="space-y-5">
                                <div className="mx-auto w-full max-w-[280px]">
                                    <Phone src={step.image} alt={step.alt} />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-sm font-semibold text-brand tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                                    <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
                                    <p className="text-[15px] leading-relaxed text-muted-foreground">{step.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                <div className="grid gap-16 md:grid-cols-2 md:gap-12">
                    <Section id="couple-title" eyebrow="Para o casal" title="Cada um com a sua conta, e uma conta do casal">
                        <p>
                            Convide a outra pessoa e criem uma conta compartilhada para as contas da casa. Cada um continua com a própria conta
                            pessoal, e vocês escolhem como dividir as despesas fixas: tudo junto, proporcional à renda ou meio a meio.
                        </p>
                        <p>No fim do mês, o app mostra quem passou quanto para quem. Dá para sair do casal quando quiser.</p>
                    </Section>

                    <Section id="bank-title" eyebrow="Seu banco" title="Conexão direta com o banco, em breve">
                        <p>
                            Estamos preparando a conexão pelo próprio Destinne. Até lá, quem já tem conta na Pluggy (ou quer criar uma, de graça
                            para uso pessoal) conecta hoje com a própria credencial, e os lançamentos chegam sozinhos.
                        </p>
                        <p>Prefere sem banco? O registro rápido leva segundos, e dá para importar o extrato do cartão.</p>
                    </Section>
                </div>

                <Section id="privacy-title" eyebrow="Seus dados" title="Seus dados são seus">
                    <ul className="grid gap-3 sm:grid-cols-3">
                        {[
                            "Credenciais do banco criptografadas. Nem nós conseguimos ler a sua senha.",
                            "Baixe tudo ou exclua a conta quando quiser, direto nas Configurações.",
                            "Sem venda de dados e sem publicidade.",
                        ].map((item) => (
                            <li key={item} className="rounded-2xl border border-border p-4 text-sm text-foreground">
                                {item}
                            </li>
                        ))}
                    </ul>
                    <p>
                        Detalhes na{" "}
                        <Link href="/privacidade" className="font-medium text-foreground underline underline-offset-4">
                            Política de privacidade
                        </Link>
                        .
                    </p>
                </Section>

                {/* Chamada final */}
                <section aria-labelledby="cta-title" className="rounded-3xl border border-border px-6 py-10 text-center sm:px-10">
                    <h2 id="cta-title" className="font-display text-3xl font-semibold tracking-tight text-foreground text-balance">
                        Veja o app funcionando agora
                    </h2>
                    <p className="mx-auto mt-3 max-w-lg text-[15px] text-muted-foreground">
                        Abra o demo com o casal Ana e Bruno e três meses de histórico. Sem cadastro.
                    </p>
                    <HeroActions className="mt-6 flex flex-col items-center" />
                </section>
            </main>

            <footer className="border-t border-border">
                <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p>{BRAND_NAME} é um projeto independente em beta, feito por Guilherme Ramos Nepomuceno.</p>
                    <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2">
                        <Link href="/termos" className="hover:text-foreground">
                            Termos de uso
                        </Link>
                        <Link href="/privacidade" className="hover:text-foreground">
                            Privacidade
                        </Link>
                        {CONTACT_EMAIL && (
                            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground">
                                Contato
                            </a>
                        )}
                    </nav>
                </div>
            </footer>
        </div>
    )
}
