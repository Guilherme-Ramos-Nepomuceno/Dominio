"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { deleteAccount, getCurrentUser } from "@/lib/auth"
import { ApiError } from "@/lib/api"
import { coupleOutcome, coupleOutcomeText } from "@/lib/couple-exit"
import { useAccount } from "@/components/account/account-context"
import { toast } from "@/hooks/use-toast"

// ViewModel da folha "Excluir minha conta" (PRD-002, seção 5.4).
export function useDeleteAccount() {
    const router = useRouter()
    const queryClient = useQueryClient()
    const { family } = useAccount()
    const [open, setOpen] = useState(false)
    const [password, setPassword] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [deleting, setDeleting] = useState(false)

    const userId = getCurrentUser()?.id ?? ""
    const coupleNote = coupleOutcomeText(coupleOutcome(family?.members, userId))

    const openSheet = () => {
        setPassword("")
        setError(null)
        setOpen(true)
    }

    const closeSheet = () => {
        if (!deleting) setOpen(false)
    }

    const confirm = async (e: React.FormEvent) => {
        e.preventDefault()
        if (deleting || !password) return
        setDeleting(true)
        setError(null)
        try {
            await deleteAccount(password)
            queryClient.clear()
            toast({ title: "Conta excluída", description: "Seus dados foram apagados.", variant: "success" })
            router.replace("/login")
        } catch (err) {
            setError(
                err instanceof ApiError && err.status === 403
                    ? err.message
                    : "Não foi possível excluir agora. Tente de novo em instantes.",
            )
            setDeleting(false)
        }
    }

    return { open, openSheet, closeSheet, password, setPassword, error, deleting, confirm, coupleNote }
}
