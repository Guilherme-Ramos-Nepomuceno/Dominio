"use client"

import { useRouter } from "next/navigation"
import { Sparkle } from "@phosphor-icons/react"
import { FROM_DEMO_KEY, logoutUser } from "@/lib/auth"
import { useIsDemo } from "@/hooks/use-is-demo"

// Faixa do modo demo (PRD-002, 5.9), no topo de toda tela do app: deixa claro
// que nada é real e leva para o cadastro de verdade.
export function DemoBanner() {
    const router = useRouter()
    const isDemo = useIsDemo()

    if (!isDemo) return null

    const createAccount = () => {
        try {
            sessionStorage.setItem(FROM_DEMO_KEY, "1")
        } catch {
            // Sem sessionStorage, a conversão só não é contada.
        }
        logoutUser()
        router.push("/login")
    }

    return (
        <aside
            aria-label="Modo demo"
            className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm"
        >
            <Sparkle size={18} weight="fill" className="shrink-0 text-primary" aria-hidden />
            <p className="min-w-0 flex-1 text-foreground">
                <strong className="font-semibold">Você está no demo.</strong> Ana e Bruno são fictícios, e tudo some em 24 h.
            </p>
            <button
                type="button"
                onClick={createAccount}
                className="shrink-0 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-background hover:bg-primary/90 transition-colors"
            >
                Criar minha conta
            </button>
        </aside>
    )
}
