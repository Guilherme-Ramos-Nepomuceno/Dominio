"use client"

import { useSyncExternalStore } from "react"
import { isDemoSession } from "@/lib/auth"

function subscribe(onChange: () => void) {
    window.addEventListener("auth-change", onChange)
    return () => window.removeEventListener("auth-change", onChange)
}

// A sessão atual é do modo demo? A sessão fica no localStorage: lê no cliente
// (no servidor, nunca é demo) e acompanha entrar/sair pelo evento auth-change.
export function useIsDemo(): boolean {
    return useSyncExternalStore(subscribe, isDemoSession, () => false)
}
