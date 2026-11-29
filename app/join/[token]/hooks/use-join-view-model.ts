"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { acceptFamilyInvite } from "@/lib/family"

// "confirm" primeiro: abrir o link não aceita nada. A pessoa lê o que passa a
// ser compartilhado e só então aceita (consentimento explícito, PRD-002 5.5).
type Status = "confirm" | "loading" | "success" | "error"

export function useJoinViewModel(token: string) {
    const router = useRouter()
    const [status, setStatus] = useState<Status>("confirm")
    const [message, setMessage] = useState("")

    const accept = async () => {
        if (status === "loading") return
        setStatus("loading")
        try {
            await acceptFamilyInvite(token)
            setStatus("success")
            window.dispatchEvent(new Event("auth-change"))
            setTimeout(() => router.push("/settings"), 1800)
        } catch (error: any) {
            setStatus("error")
            setMessage(error?.message || "Não foi possível aceitar o convite.")
        }
    }

    return { status, message, accept }
}
