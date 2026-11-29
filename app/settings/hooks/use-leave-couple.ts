"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getCurrentUser } from "@/lib/auth"
import { leaveFamily } from "@/lib/family"
import { setActiveAccountSelection } from "@/lib/active-account"
import { coupleOutcome, leaveCoupleText } from "@/lib/couple-exit"
import { useAccount } from "@/components/account/account-context"
import { toast } from "@/hooks/use-toast"

// ViewModel de "Sair do casal" (PRD-002, seção 5.5).
export function useLeaveCouple() {
    const queryClient = useQueryClient()
    const { family, selection, refreshFamily } = useAccount()
    const [open, setOpen] = useState(false)
    const [leaving, setLeaving] = useState(false)

    const outcome = coupleOutcome(family?.members, getCurrentUser()?.id ?? "")
    const text = leaveCoupleText(outcome)

    const confirm = async () => {
        if (leaving) return
        setLeaving(true)
        try {
            await leaveFamily()
            setOpen(false)
            toast({ title: "Você saiu do casal", description: "O acesso aos dados foi cortado dos dois lados.", variant: "success" })
            // Estava olhando o parceiro ou a conta do casal: essa conta não é
            // mais acessível, então volta para a pessoal (com recarga, como a
            // troca de conta faz).
            if (selection.type !== "personal") {
                setActiveAccountSelection({ type: "personal" })
                window.location.reload()
                return
            }
            queryClient.clear()
            await refreshFamily()
        } catch (error: any) {
            toast({ title: "Não foi possível sair agora", description: error?.message ?? "Tente de novo em instantes.", variant: "destructive" })
        } finally {
            setLeaving(false)
        }
    }

    return { canLeave: text !== null, text, open, setOpen, leaving, confirm }
}
