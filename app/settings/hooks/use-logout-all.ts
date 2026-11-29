"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { logoutAllDevices } from "@/lib/auth"
import { toast } from "@/hooks/use-toast"

// ViewModel de "Sair de todos os aparelhos" (PRD-002, 5.7).
export function useLogoutAll() {
    const router = useRouter()
    const queryClient = useQueryClient()
    const [open, setOpen] = useState(false)
    const [leaving, setLeaving] = useState(false)

    const confirm = async () => {
        if (leaving) return
        setLeaving(true)
        try {
            await logoutAllDevices()
            queryClient.clear()
            toast({ title: "Sessões encerradas", description: "Entre de novo para continuar.", variant: "success" })
            router.replace("/login")
        } catch (error: any) {
            toast({ title: "Não foi possível sair agora", description: error?.message ?? "Tente de novo em instantes.", variant: "destructive" })
            setLeaving(false)
        }
    }

    return { open, setOpen, leaving, confirm }
}
