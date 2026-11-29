"use client"

import { useEffect, useState } from "react"
import { fetchApi } from "@/lib/api"
import { toast } from "@/hooks/use-toast"

// "Me avise quando chegar" da conexão direta com o banco (PRD-002, 5.10). O
// pedido fica guardado na conta da pessoa (vale em qualquer aparelho) e conta
// como sinal de demanda no painel de admin.
export function useBankDirectInterest() {
    const [asked, setAsked] = useState<boolean | null>(null)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let cancelled = false
        fetchApi("/users/me")
            .then((profile) => !cancelled && setAsked(!!profile?.bankDirectInterestAt))
            .catch(() => !cancelled && setAsked(false))
        return () => {
            cancelled = true
        }
    }, [])

    const ask = async () => {
        if (saving || asked) return
        setSaving(true)
        try {
            await fetchApi("/users/me/bank-direct-interest", { method: "POST" })
            setAsked(true)
        } catch (error: any) {
            toast({ title: "Não foi possível registrar agora", description: error?.message ?? "Tente de novo em instantes.", variant: "destructive" })
        } finally {
            setSaving(false)
        }
    }

    return { asked: asked === true, loading: asked === null, saving, ask }
}
