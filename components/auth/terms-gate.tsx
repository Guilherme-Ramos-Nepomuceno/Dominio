"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Scroll } from "@phosphor-icons/react"
import { acceptCurrentTerms, getCurrentUser, logoutUser, refreshCurrentUser } from "@/lib/auth"
import { TERMS_VERSION, needsTermsAcceptance } from "@/lib/legal"

type GateState = "checking" | "ask" | "ok"

// Conta sem aceite da versão vigente dos termos (antiga, ou os termos mudaram):
// o app só abre depois do aceite (PRD-002, 5.3). Antes de perguntar, relê o
// perfil na API, porque o aceite pode ter sido feito em outro aparelho.
export function TermsGate({ children }: { children: React.ReactNode }) {
    const router = useRouter()
    // O demo não pede aceite: a conta é fictícia e não guarda dado de ninguém.
    const [state, setState] = useState<GateState>(() => {
        const user = getCurrentUser()
        return user?.isDemo || !needsTermsAcceptance(user?.termsVersion) ? "ok" : "checking"
    })
    const [accepting, setAccepting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (state !== "checking") return
        let cancelled = false
        refreshCurrentUser()
            .then((user) => !cancelled && setState(needsTermsAcceptance(user?.termsVersion) ? "ask" : "ok"))
            .catch(() => !cancelled && setState("ask"))
        return () => {
            cancelled = true
        }
    }, [state])

    const accept = async () => {
        if (accepting) return
        setAccepting(true)
        setError(null)
        try {
            await acceptCurrentTerms(TERMS_VERSION)
            setState("ok")
        } catch (err: any) {
            setError(err?.message ?? "Não foi possível registrar o aceite. Tente de novo.")
            setAccepting(false)
        }
    }

    if (state === "ok") return <>{children}</>
    if (state === "checking") return null

    return (
        <main className="min-h-screen bg-background flex items-center justify-center px-4">
            <div className="w-full max-w-sm">
                <Scroll size={44} weight="duotone" className="text-muted-foreground" aria-hidden />
                <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">Antes de continuar</h1>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                    <p>
                        Publicamos os Termos de uso e a Política de privacidade do Destinne. Eles dizem quais dados o app guarda, para
                        quê, com quem e o que você pode fazer com eles (baixar, corrigir, excluir).
                    </p>
                    <p>Para seguir usando o app, leia e aceite os dois.</p>
                </div>
                <ul className="mt-4 space-y-1 text-sm font-medium">
                    <li>
                        <Link href="/termos" target="_blank" className="text-primary underline underline-offset-4">
                            Termos de uso
                        </Link>
                    </li>
                    <li>
                        <Link href="/privacidade" target="_blank" className="text-primary underline underline-offset-4">
                            Política de privacidade
                        </Link>
                    </li>
                </ul>
                {error && (
                    <p role="alert" className="mt-4 text-sm text-expense">
                        {error}
                    </p>
                )}
                <button
                    type="button"
                    onClick={accept}
                    disabled={accepting}
                    className="mt-6 flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-background hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                    {accepting ? "Registrando..." : "Li e aceito"}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        logoutUser()
                        router.replace("/login")
                    }}
                    className="mt-3 w-full text-center text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    Agora não, sair
                </button>
            </div>
        </main>
    )
}
