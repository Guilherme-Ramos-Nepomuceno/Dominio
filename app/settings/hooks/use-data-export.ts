"use client"

import { useState } from "react"
import { fetchApi } from "@/lib/api"
import { exportFileName } from "@/lib/data-export"
import { useAccount } from "@/components/account/account-context"
import { toast } from "@/hooks/use-toast"

// ViewModel de "Baixar meus dados" (PRD-002, seção 5.6). Exporta a conta
// ativa: a pessoal ou, com ela selecionada, a conta do casal.
export function useDataExport() {
    const { selection } = useAccount()
    const [downloading, setDownloading] = useState(false)
    const isCouple = selection.type === "couple"

    const download = async () => {
        if (downloading) return
        setDownloading(true)
        try {
            const data = await fetchApi("/users/me/export")
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.href = url
            link.download = exportFileName(new Date(), isCouple)
            document.body.appendChild(link)
            link.click()
            link.remove()
            URL.revokeObjectURL(url)
        } catch (error: any) {
            toast({ title: "Não foi possível baixar agora", description: error?.message ?? "Tente de novo em instantes.", variant: "destructive" })
        } finally {
            setDownloading(false)
        }
    }

    return { isCouple, downloading, download }
}
