"use client"

import { ROOT_ENTRY_SCRIPT } from "@/lib/entry"

// Script embutido, no formato do guia do Next (preventing-flash-before-hydration):
// roda na carga da página; na navegação interna quem decide é o AuthGuard.
export function RootEntryScript() {
    return (
        <script
            type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: ROOT_ENTRY_SCRIPT }}
        />
    )
}
