"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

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
//
// Com o teclado do celular aberto isso não serve: o iOS não encolhe a página,
// só a área visível, e ainda a desloca para mostrar o campo. Aí o painel vira
// uma camada fixa do tamanho exato da área visível (`keyboard`), sem o
// cabeçalho nem o espaço da barra de baixo.

// Mais que isso a menos na altura visível é teclado, não a barra do navegador.
const KEYBOARD_MIN_PX = 120

export interface KeyboardBox {
  top: number
  height: number
}

function readKeyboardBox(el: HTMLElement): KeyboardBox | null {
  const vv = window.visualViewport
  if (!vv || window.matchMedia("(min-width: 768px)").matches) return null
  // Só o teclado deste painel: uma folha aberta por cima cuida do dela.
  if (!el.contains(document.activeElement)) return null
  // Vezes a escala: zoom com os dedos também encolhe a área visível.
  const hidden = document.documentElement.clientHeight - vv.height * vv.scale
  if (hidden < KEYBOARD_MIN_PX) return null
  return { top: Math.round(vv.offsetTop), height: Math.round(vv.height) }
}

export function useFillViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [height, setHeight] = useState<number | null>(null)
  const [keyboard, setKeyboard] = useState<KeyboardBox | null>(null)
  const keyboardOpen = keyboard !== null

  // Acompanha o teclado abrindo, fechando e a área visível se deslocando.
  useEffect(() => {
    const el = ref.current
    const vv = window.visualViewport
    if (!el || !vv) return
    const update = () => {
      const next = readKeyboardBox(el)
      setKeyboard((prev) => (prev?.top === next?.top && prev?.height === next?.height ? prev : next))
    }
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [])

  // Altura normal, sem teclado (fixo, o painel não tem como ser medido).
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || keyboardOpen) return
    const main = el.closest("main")

    const fit = () => {
      if (readKeyboardBox(el)) return
      const rect = el.getBoundingClientRect()
      const below = main ? Math.max(0, main.getBoundingClientRect().bottom - rect.bottom) : 0
      const vv = window.visualViewport
      const viewport = vv ? vv.height * vv.scale : window.innerHeight
      setHeight(Math.max(320, Math.floor(viewport - (rect.top + window.scrollY) - below)))
    }

    fit()
    window.addEventListener("resize", fit)
    window.visualViewport?.addEventListener("resize", fit)
    return () => {
      window.removeEventListener("resize", fit)
      window.visualViewport?.removeEventListener("resize", fit)
    }
  }, [keyboardOpen])

  return { ref, height, keyboard }
}
