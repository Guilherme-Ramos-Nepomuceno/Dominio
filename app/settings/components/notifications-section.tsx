"use client"

import { Bell, BellSlash } from "@phosphor-icons/react"
import { IosInstallSteps } from "@/components/pwa/ios-install-steps"
import { Switch } from "@/components/ui/switch"
import { SectionTitle } from "@/app/plan/components/plan-ui"
import { Skeleton } from "@/components/ui/skeleton"
import { usePushNotifications } from "@/hooks/use-push-notifications"
import type { NotificationPrefs } from "@/lib/push"

const PREFS: Array<{ key: keyof NotificationPrefs; label: string; description: string }> = [
  { key: "weekStart", label: "Começo da semana", description: "Quanto você tem para gastar na semana que começa." },
  { key: "weekly80", label: "80% do limite da semana", description: "Aviso quando a semana chegar a 80% do limite." },
  { key: "monthPlan", label: "Plano do mês", description: "Lembrete para planejar e fechar o mês." },
  { key: "bankTransactions", label: "Lançamentos do banco", description: "Quando o banco trouxer lançamentos novos para revisar (no máximo um aviso por dia)." },
  { key: "bankConnection", label: "Conexão com o banco", description: "Quando um banco parar de sincronizar ou a autorização estiver perto de vencer." },
]

// Configurações > Notificações: ativar push neste aparelho e escolher os avisos.
export function NotificationsSection() {
  const push = usePushNotifications()

  return (
    <section aria-labelledby="settings-notifications" className="space-y-3">
      <SectionTitle id="settings-notifications">Notificações</SectionTitle>

      {push.isLoading ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : push.publicKey === null ? (
        <p className="text-sm text-muted-foreground">
          As notificações ainda não estão disponíveis no servidor. Assim que forem liberadas, você poderá ativá-las aqui.
        </p>
      ) : push.support === "ios-needs-install" ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            No iPhone, as notificações funcionam com o Destinne instalado na tela inicial (iOS 16.4 ou mais novo):
          </p>
          <IosInstallSteps />
        </div>
      ) : push.support === "unsupported" ? (
        <p className="text-sm text-muted-foreground">Este navegador não suporta notificações push.</p>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {push.subscribed
              ? "Ativadas neste aparelho."
              : push.permission === "denied"
                ? "As notificações estão bloqueadas para o Destinne neste navegador. Libere nas configurações do navegador."
                : "Receba avisos da semana e do plano neste aparelho."}
          </p>
          {push.subscribed ? (
            <button
              type="button"
              onClick={push.disable}
              disabled={push.isBusy}
              className="w-full flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted transition-colors disabled:opacity-50"
            >
              <BellSlash size={16} weight="bold" />
              {push.isBusy ? "Desativando..." : "Desativar neste aparelho"}
            </button>
          ) : (
            <button
              type="button"
              onClick={push.enable}
              disabled={push.isBusy || push.permission === "denied"}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-background hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Bell size={16} weight="bold" />
              {push.isBusy ? "Ativando..." : "Ativar notificações"}
            </button>
          )}
        </div>
      )}

      {push.publicKey && (
        <div className="divide-y divide-border border-t border-border">
          {PREFS.map((pref) => (
            <div key={pref.key} className="flex items-center gap-3 py-3.5">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{pref.label}</p>
                <p className="text-xs text-muted-foreground">{pref.description}</p>
              </div>
              <Switch
                checked={push.prefs[pref.key]}
                onCheckedChange={(checked) => push.updatePref(pref.key, checked)}
                aria-label={pref.label}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
