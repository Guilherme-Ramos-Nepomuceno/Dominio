"use client"

import Link from "next/link"
import { useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight } from "@phosphor-icons/react"
import { SIGNUP_INTENT_KEY, isAuthenticated, startDemo } from "@/lib/auth"
import { cn } from "@/lib/utils"

function subscribe(onChange: () => void) {
    window.addEventListener("auth-change", onChange)
    return () => window.removeEventListener("auth-change", onChange)
}

// Quem está no demo vê "Abrir o app" no lugar de "Criar conta" (conta de
// verdade nem para aqui: vai direto para o app, ver lib/entry.ts). No servidor a
// página sai sempre como para quem chega (é o que o link do LinkedIn mostra).
function useSignedIn(): boolean {
    return useSyncExternalStore(subscribe, isAuthenticated, () => false)
}

const primary =
    "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-background transition-colors hover:bg-primary/90 disabled:opacity-60"
const secondary =
    "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted"

export function HeaderAction() {
    const signedIn = useSignedIn()
    return (
        <Link href={signedIn ? "/inicio" : "/login"} className="text-sm font-semibold text-foreground hover:underline underline-offset-4">
            {signedIn ? "Abrir o app" : "Entrar"}
        </Link>
    )
}

// Chamada principal: o demo (ver sem cadastro) e criar conta.
export function HeroActions({ className }: { className?: string }) {
    const router = useRouter()
    const signedIn = useSignedIn()
    const [starting, setStarting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const openDemo = async () => {
        if (starting) return
        setStarting(true)
        setError(null)
        const result = await startDemo()
        if (result.success) {
            router.push("/inicio")
            return
        }
        setError(result.message ?? "Não foi possível abrir o demo agora.")
        setStarting(false)
    }

    const signUp = () => {
        try {
            sessionStorage.setItem(SIGNUP_INTENT_KEY, "1")
        } catch {
            // Sem sessionStorage, o login abre na aba "Entrar".
        }
        router.push("/login")
    }

    return (
        <div className={cn("space-y-3", className)}>
            <div className="flex flex-col gap-3 sm:flex-row">
                {signedIn ? (
                    <Link href="/inicio" className={primary}>
                        Abrir o app
                        <ArrowRight size={16} weight="bold" aria-hidden />
                    </Link>
                ) : (
                    <>
                        <button type="button" onClick={openDemo} disabled={starting} className={primary}>
                            {starting ? "Montando o demo..." : "Ver demo"}
                            {!starting && <ArrowRight size={16} weight="bold" aria-hidden />}
                        </button>
                        <button type="button" onClick={signUp} className={secondary}>
                            Criar conta grátis
                        </button>
                    </>
                )}
            </div>
            {!signedIn && (
                <p className="text-xs text-muted-foreground">
                    O demo é um casal fictício, sem cadastro. Mexa à vontade: tudo some em 24 h.
                </p>
            )}
            {error && (
                <p role="alert" className="text-sm text-expense">
                    {error}
                </p>
            )}
        </div>
    )
}
