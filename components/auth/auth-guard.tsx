"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { getCurrentUser, isAuthenticated, isReturningVisitor } from "@/lib/auth"
import { APP_HOME, opensAppFromRoot } from "@/lib/entry"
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
        const isAuth = isAuthenticated()

        if (isOpen) {
            // Logado não para na página pública: o app instalado antes dela
            // existir ainda abre em "/".
            if (pathname === "/" && opensAppFromRoot(getCurrentUser())) {
                router.replace(APP_HOME)
                return
            }
            // Quem já usa o app e saiu volta para o login, não para a página
            // pública (que fica para quem nunca entrou neste navegador).
            if (pathname === "/" && !isAuth && isReturningVisitor()) {
                router.replace("/login")
                return
            }
            setAuthorized(true)
            return
        }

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
