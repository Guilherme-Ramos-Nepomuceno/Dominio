"use client"

import { useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { loginUser, registerUser, startDemo, FROM_DEMO_KEY, SIGNUP_INTENT_KEY, PASSWORD_MIN_LENGTH } from "@/lib/auth"
import { trackEvent } from "@/lib/events"

const noSubscribe = () => () => {}

// Veio do demo ou do "Criar conta grátis" da página pública: abre no cadastro.
function readFromDemo(): boolean {
    try {
        return !!sessionStorage.getItem(FROM_DEMO_KEY) || !!sessionStorage.getItem(SIGNUP_INTENT_KEY)
    } catch {
        return false
    }
}

export function useLoginViewModel() {
    const router = useRouter()
    // Veio do "Criar minha conta" do demo: abre direto no cadastro, até a
    // pessoa trocar de aba.
    const fromDemo = useSyncExternalStore(noSubscribe, readFromDemo, () => false)
    const [modeChoice, setIsLogin] = useState<boolean | null>(null)
    const isLogin = modeChoice ?? !fromDemo
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    // Form States
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    // Cadastro só com aceite dos Termos e da Política (PRD-002, 5.3).
    const [acceptTerms, setAcceptTerms] = useState(false)
    const [startingDemo, setStartingDemo] = useState(false)

    const handleStartDemo = async () => {
        if (startingDemo) return
        setError("")
        setStartingDemo(true)
        const result = await startDemo()
        if (result.success) {
            router.push("/inicio")
            return
        }
        setError(result.message || "Não foi possível abrir o demo agora.")
        setStartingDemo(false)
    }

    const redirectAfterAuth = (isNewAccount = false) => {
        const pendingInvite = sessionStorage.getItem("finance-post-login-redirect")
        if (pendingInvite) {
            sessionStorage.removeItem("finance-post-login-redirect")
            router.push(pendingInvite)
            return
        }
        // Conta nova: começa em Planejar, com o guiado de montar o plano.
        router.push(isNewAccount ? "/plan" : "/inicio")
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError("")
        setLoading(true)

        // Simula delay de rede para UX
        await new Promise(resolve => setTimeout(resolve, 1000))

        if (isLogin) {
            const result = await loginUser(email, password)
            if (result.success) {
                redirectAfterAuth()
            } else {
                setError(result.message || "Erro ao entrar")
                setLoading(false)
            }
        } else {
            if (!name) {
                setError("Nome é obrigatório")
                setLoading(false)
                return
            }
            if (!acceptTerms) {
                setError("Para criar a conta, aceite os Termos de uso e a Política de privacidade.")
                setLoading(false)
                return
            }
            if (password.length < PASSWORD_MIN_LENGTH) {
                setError(`A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
                setLoading(false)
                return
            }
            const result = await registerUser(name, email, password)
            if (result.success) {
                try {
                    sessionStorage.removeItem(SIGNUP_INTENT_KEY)
                    if (sessionStorage.getItem(FROM_DEMO_KEY)) {
                        sessionStorage.removeItem(FROM_DEMO_KEY)
                        trackEvent("demo_converted")
                    }
                } catch {
                    // Sem sessionStorage, a conversão só não é contada.
                }
                redirectAfterAuth(true)
            } else {
                setError(result.message || "Erro ao cadastrar")
                setLoading(false)
            }
        }
    }

    const toggleMode = () => {
        setIsLogin(!isLogin)
        setError("")
    }

    return {
        isLogin,
        setIsLogin,
        loading,
        error,
        name,
        setName,
        email,
        setEmail,
        password,
        setPassword,
        acceptTerms,
        setAcceptTerms,
        startingDemo,
        handleStartDemo,
        handleSubmit,
        toggleMode,
        setError
    }
}
