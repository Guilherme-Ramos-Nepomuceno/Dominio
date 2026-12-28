"use client"

import { useEffect, type ReactNode } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { BottomNav } from "./bottom-nav"
import { DesktopNav } from "./desktop-nav"

interface AppLayoutProps {
  children: ReactNode
  /** Mostra o seletor de mês no cabeçalho mobile fixo (Home, Stats, Categoria, Fatura). */
  showMonthFilter?: boolean
  /**
   * Ação principal da tela de cadastro (ex: "Nova categoria", "Nova reserva").
   * Com ela, o "+" central do menu faz essa ação em vez do registro rápido —
   * a tela não precisa de um botão flutuante próprio.
   */
  primaryAction?: { label: string; onPress: () => void }
  /** Telas "principal + painel" no desktop (Home, Planejar, Semana, Admin): largura toda e o fundo do painel. */
  wide?: boolean
}

// Add imports
import { NotificationCenter } from "@/components/notifications/notification-center"
import { AccountSwitcher } from "@/components/account/account-switcher"
import { MonthHeaderSelector } from "@/components/ui/month-header-selector"
import { QuickAddSheet } from "@/components/quick-add/quick-add-sheet"
import { useQuickAddViewModel } from "@/components/quick-add/use-quick-add-view-model"
import { useAccount } from "@/components/account/account-context"
import { useNavTrail } from "./back-link"
import { BrandWordmark } from "@/components/brand/brand"
import { useSidebarCollapsed } from "@/hooks/use-sidebar-collapsed"
import { QUICK_ADD_OPEN_EVENT } from "@/components/guide/sample-preview"
import { DemoBanner } from "@/components/demo/demo-banner"

export function AppLayout({ children, showMonthFilter = false, primaryAction, wide = false }: AppLayoutProps) {
  const { isReadOnly } = useAccount()
  // Anota as telas visitadas para o "← Voltar" das telas derivadas.
  useNavTrail()
  // Um só registro rápido: aberto pelo "+" do menu — central no celular, no topo do menu lateral no desktop.
  const quickAdd = useQuickAddViewModel()
  const onQuickAdd = isReadOnly ? undefined : (primaryAction?.onPress ?? quickAdd.openSheet)
  const sidebar = useSidebarCollapsed()

  // "Registrar um gasto" de dentro do conteúdo (ex.: exemplos da conta nova).
  const { openSheet } = quickAdd
  useEffect(() => {
    if (isReadOnly) return
    window.addEventListener(QUICK_ADD_OPEN_EVENT, openSheet)
    return () => window.removeEventListener(QUICK_ADD_OPEN_EVENT, openSheet)
  }, [isReadOnly, openSheet])

  return (
    // flow-root: a margem de cima do <main> (barra do celular) fica dentro
    // desta div em vez de vazar para fora e somar 4rem de rolagem à tela.
    <div className={cn("flow-root min-h-screen bg-background", wide && "with-panel")}>
      <DesktopNav
        collapsed={sidebar.collapsed}
        onToggleCollapsed={sidebar.toggle}
        onQuickAdd={onQuickAdd}
        quickAddLabel={primaryAction?.label}
      />

      {/* Mobile Top Header */}
      {/* No PWA do iPhone (statusBarStyle black-translucent) o app desenha por
          baixo da barra de status: o cabeçalho reserva essa faixa
          (safe-area-inset-top, 0 fora do iPhone) e a linha de 4rem vem abaixo. */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-background/80 backdrop-blur-md border-b border-border z-40 flex items-center pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] justify-between gap-2">
        {/* Marca à esquerda (leva para a Home); à direita, avisos, mês e conta. */}
        <h1 className="text-lg shrink-0">
          <Link href="/inicio" aria-label="Destinne, ir para o início" className="flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <BrandWordmark />
          </Link>
        </h1>
        {/* A linha tem ~360px no celular: a conta fica só no ícone e o mês é o
            único que encolhe (com reticências), para nada sair da tela. Sem
            conta do casal o AccountSwitcher não renderiza nada. */}
        <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
          <div className="shrink-0">
            <NotificationCenter />
          </div>
          {showMonthFilter && (
            // min-w: o mês nunca encolhe até sumir (no iPhone a largura chegou a
            // zero); abaixo disso quem cede é o texto, com reticências.
            <div className="flex min-w-[4.75rem] shrink justify-end">
              <MonthHeaderSelector className="min-w-0" />
            </div>
          )}
          <div className="shrink-0 empty:hidden">
            <AccountSwitcher compact />
          </div>
        </div>
      </div>

      {/* Main content */}
      {/* pb usa calc() somando o BottomNav flutuante (0.75rem do rodapé + h-16 = 4.75rem) + folga (2.25rem) +
          env(safe-area-inset-bottom) para nunca deixar o último elemento do conteúdo
          coberto pelo BottomNav fixo, mesmo em iPhones com home indicator. */}
      <main
        className={cn(
          "pb-[calc(7rem+env(safe-area-inset-bottom))] pt-2 md:pt-0 md:pb-8 mt-[calc(4rem+env(safe-area-inset-top))] md:mt-0",
          "md:transition-[padding] md:duration-200 motion-reduce:transition-none",
          sidebar.collapsed ? "md:pl-20" : "md:pl-64",
        )}
      >
        <div className={cn("container mx-auto px-4 py-6 md:py-8 xl:px-10", wide ? "max-w-7xl xl:max-w-none" : "max-w-7xl")}>
          <DemoBanner />
          {children}
        </div>
      </main>

      <BottomNav onQuickAdd={onQuickAdd} quickAddLabel={primaryAction?.label} />
      {!isReadOnly && <QuickAddSheet vm={quickAdd} />}
    </div>
  )
}
