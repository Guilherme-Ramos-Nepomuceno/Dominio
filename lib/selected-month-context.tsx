"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { resolveMonthChoice, serializeMonthChoice } from "@/lib/month-choice"
import { getSettings } from "@/lib/storage"
import {
  getCurrentPlanMonthKey,
  getPlanPeriod,
  isInPlanMonth,
  normalizeMonthStartDay,
  parseMonthKey,
  periodLabel,
  type PlanPeriod,
} from "@/lib/period"

const STORAGE_KEY = "dominio:selected-month"
// Cache do dia de início do mês (Configurações) para a primeira pintura já
// usar o período certo, antes do GET /settings responder.
const START_DAY_KEY = "dominio:month-start-day"
// De quanto em quanto tempo o app aberto confere se o mês virou.
const TURN_CHECK_MS = 60_000

interface SelectedMonthContextValue {
  selectedMonth: string
  setSelectedMonth: (month: string) => void
  // Dia em que o "mês" começa (1 = mês civil). Ver lib/period.ts.
  monthStartDay: number
  // Período (datas) do mês selecionado.
  period: PlanPeriod
  // "5 nov – 4 dez" quando monthStartDay ≠ 1; null no mês civil.
  periodRangeLabel: string | null
  // Mês do plano que contém hoje ("YYYY-MM").
  currentMonth: string
  // Uma data (string da API) cai no mês selecionado (ou em `month`, se dado)?
  isInMonth: (dateString: string, month?: string) => boolean
}

const SelectedMonthContext = createContext<SelectedMonthContextValue | null>(null)

function readCachedStartDay(): number {
  try {
    return normalizeMonthStartDay(localStorage.getItem(START_DAY_KEY) ?? 1)
  } catch {
    return 1
  }
}

function readStoredChoice(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function SelectedMonthProvider({ children }: { children: ReactNode }) {
  // Já nasce com o que está salvo: as telas trocam o mês nos efeitos delas, que
  // rodam antes dos daqui. Não quebra a hidratação porque só as telas de dentro
  // do app mostram o mês, e elas não saem prontas do servidor (AuthGuard).
  const [monthStartDay, setMonthStartDay] = useState(readCachedStartDay)
  const [currentMonth, setCurrentMonth] = useState(() => getCurrentPlanMonthKey(monthStartDay))
  const [selectedMonth, setSelectedMonthState] = useState(() => resolveMonthChoice(readStoredChoice(), currentMonth))
  // Os mesmos valores para os listeners, que não são refeitos a cada render.
  const startDayRef = useRef(monthStartDay)
  const currentMonthRef = useRef(currentMonth)
  const pathname = usePathname()
  // Token com que as configurações foram lidas: o login/cadastro não recarrega
  // a página, então a troca de rota depois dele dispara uma nova leitura.
  const loadedForToken = useRef<string | null>(null)
  const loadRef = useRef<() => void>(() => {})

  // Recalcula o mês de hoje; a escolha salva só vale se foi feita nele.
  const syncMonth = useCallback((startDay: number) => {
    const current = getCurrentPlanMonthKey(startDay)
    startDayRef.current = startDay
    currentMonthRef.current = current
    setMonthStartDay(startDay)
    setCurrentMonth(current)
    setSelectedMonthState(resolveMonthChoice(readStoredChoice(), current))
  }, [])

  // O mês pode virar com o app aberto, ou parado em segundo plano no celular.
  useEffect(() => {
    const check = () => {
      if (getCurrentPlanMonthKey(startDayRef.current) !== currentMonthRef.current) syncMonth(startDayRef.current)
    }
    const timer = setInterval(check, TURN_CHECK_MS)
    document.addEventListener("visibilitychange", check)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [syncMonth])

  // Dia de início vem das Configurações da conta ativa; relê ao logar e
  // quando a tela de Configurações salva (evento settings-update).
  useEffect(() => {
    let cancelled = false
    const load = () => {
      const token = localStorage.getItem("finance-token")
      if (!token) return
      loadedForToken.current = token
      getSettings()
        .then((settings) => {
          if (cancelled) return
          const day = normalizeMonthStartDay(settings.monthStartDay ?? 1)
          syncMonth(day)
          try {
            localStorage.setItem(START_DAY_KEY, String(day))
          } catch {
            // sem cache, só perde a primeira pintura certa
          }
        })
        .catch(() => {})
    }
    loadRef.current = load
    load()
    window.addEventListener("settings-update", load)
    window.addEventListener("auth-change", load)
    return () => {
      cancelled = true
      window.removeEventListener("settings-update", load)
      window.removeEventListener("auth-change", load)
    }
  }, [syncMonth])

  useEffect(() => {
    const token = localStorage.getItem("finance-token")
    if (token && token !== loadedForToken.current) loadRef.current()
  }, [pathname])

  const setSelectedMonth = useCallback((month: string) => {
    setSelectedMonthState(month)
    localStorage.setItem(STORAGE_KEY, serializeMonthChoice(month, currentMonthRef.current))
  }, [])

  const value = useMemo<SelectedMonthContextValue>(() => {
    const { year, month } = parseMonthKey(selectedMonth)
    return {
      selectedMonth,
      setSelectedMonth,
      monthStartDay,
      period: getPlanPeriod(year, month, monthStartDay),
      periodRangeLabel: periodLabel(selectedMonth, monthStartDay),
      currentMonth,
      isInMonth: (dateString: string, m?: string) => isInPlanMonth(dateString, m ?? selectedMonth, monthStartDay),
    }
  }, [selectedMonth, setSelectedMonth, monthStartDay, currentMonth])

  return <SelectedMonthContext.Provider value={value}>{children}</SelectedMonthContext.Provider>
}

export function useSelectedMonth() {
  const ctx = useContext(SelectedMonthContext)
  if (!ctx) throw new Error("useSelectedMonth must be used within a SelectedMonthProvider")
  return ctx
}
