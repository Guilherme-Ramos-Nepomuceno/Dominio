"use client"

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

// --- Lista de conversas aberta ou fechada (desktop), salva no navegador ---

const PANEL_KEY = "dominio:assistant-conversations-open"
const PANEL_EVENT = "assistant-conversations-change"
let panelMemory = true

function readPanel(): boolean {
  try {
    const stored = localStorage.getItem(PANEL_KEY)
    return stored === null ? panelMemory : stored === "1"
  } catch {
    return panelMemory
  }
}

function subscribePanel(onChange: () => void) {
  window.addEventListener(PANEL_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(PANEL_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

export function useConversationPanel() {
  const open = useSyncExternalStore(subscribePanel, readPanel, () => true)
  const toggle = useCallback(() => {
    const next = !readPanel()
    panelMemory = next
    try {
      localStorage.setItem(PANEL_KEY, next ? "1" : "0")
    } catch {
      // Aba privada: só não lembra na próxima visita.
    }
    window.dispatchEvent(new Event(PANEL_EVENT))
  }, [])
  return { open, toggle }
}

// --- Painel do chat do tamanho da tela ---
//
// A conversa rola por dentro do painel; a lista e o campo de mensagem ficam
// parados. A altura é o que sobra da tela abaixo do topo do painel, descontado
// o espaço que o layout reserva embaixo (respiro e a barra do celular).
export function useFillViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [height, setHeight] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const main = el.closest("main")

    const fit = () => {
      const rect = el.getBoundingClientRect()
      const below = main ? Math.max(0, main.getBoundingClientRect().bottom - rect.bottom) : 0
      const viewport = window.visualViewport?.height ?? window.innerHeight
      setHeight(Math.max(320, Math.floor(viewport - (rect.top + window.scrollY) - below)))
    }

    fit()
    window.addEventListener("resize", fit)
    window.visualViewport?.addEventListener("resize", fit)
    return () => {
      window.removeEventListener("resize", fit)
      window.visualViewport?.removeEventListener("resize", fit)
    }
  }, [])

  return { ref, height }
}
