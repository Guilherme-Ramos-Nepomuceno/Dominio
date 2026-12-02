"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { isAuthenticated } from "@/lib/auth"
import { TermsGate } from "./terms-gate"

// Só para quem não entrou: quem já tem sessão vai para a Home.
const PUBLIC_ROUTES = ["/login"]
// Abertas para todo mundo, com ou sem sessão, e sem pedir o aceite dos termos:
// a página pública e os próprios termos. Saem prontas do servidor (o link
// compartilhado precisa mostrar conteúdo, não uma tela vazia).
const OPEN_ROUTES = ["/", "/termos", "/privacidade"]

export function AuthGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter()
    const pathname = usePathname()
    const [authorized, setAuthorized] = useState(false)
    const isOpen = OPEN_ROUTES.includes(pathname)
    const isPublic = PUBLIC_ROUTES.includes(pathname)

    useEffect(() => {
        if (isOpen) {
            setAuthorized(true)
            return
        }

        const isAuth = isAuthenticated()

        if (isPublic) {
            if (isAuth) {
                router.push("/inicio")
                return
            }
            setAuthorized(true)
            return
        }

        if (!isAuth) {
            // Preserva o convite de família e o pedido de acesso de outra IA
            // (MCP, com o ?pedido=) para retomar após o login/cadastro.
            if (pathname.startsWith("/join/")) {
                sessionStorage.setItem("finance-post-login-redirect", pathname)
            } else if (pathname === "/conectar-ia") {
                sessionStorage.setItem("finance-post-login-redirect", pathname + window.location.search)
            }
            router.push("/login")
            setAuthorized(false)
        } else {
            setAuthorized(true)
        }
    }, [pathname, router, isOpen, isPublic])

    if (isOpen) return <>{children}</>
    if (!authorized) return null
    if (isPublic) return <>{children}</>

    return <TermsGate>{children}</TermsGate>
}
