"use client"

import { ArrowSquareOut, CircleNotch } from "@phosphor-icons/react"
import { AppSelect } from "@/components/ui/app-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { AssistantSetup } from "../hooks/use-assistant-setup"

const providerHint: Record<string, string> = {
  ANTHROPIC: "Chave da API da Anthropic (não é a assinatura do Claude.ai).",
  OPENAI: "Chave da API da OpenAI (não é a assinatura do ChatGPT Plus).",
  OPENROUTER: "Uma chave dá acesso a modelos de vários provedores.",
  GOOGLE: "Chave do Google AI Studio. Tem uso gratuito com limites.",
}

// Formulário da chave de API. O mesmo na primeira configuração e no "Trocar".
export function SetupForm({ setup, isCoupleAccount }: { setup: AssistantSetup; isCoupleAccount: boolean }) {
  const fieldId = "assistant-api-key"

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium">Qual IA você usa?</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Provedor de IA">
          {setup.providers.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={setup.provider === p.id}
              onClick={() => setup.changeProvider(p.id)}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                setup.provider === p.id ? "border-primary bg-primary/10 font-semibold text-foreground" : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{providerHint[setup.provider]}</p>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={fieldId} className="text-sm font-medium">
            Chave de API
          </label>
          {setup.info && (
            <a href={setup.info.keysUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              Criar uma chave <ArrowSquareOut size={12} />
            </a>
          )}
        </div>
        <div className="flex gap-2">
          <Input
            id={fieldId}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={setup.apiKey}
            onChange={(e) => setup.changeKey(e.target.value)}
            placeholder={setup.usingSavedKey && setup.connection ? `Chave salva terminada em …${setup.connection.keyHint}` : "Cole a chave aqui"}
            aria-invalid={!!setup.keyError}
            aria-describedby={setup.keyError ? `${fieldId}-error` : undefined}
          />
          <button
            type="button"
            onClick={setup.fetchModels}
            disabled={setup.loadingModels || (!setup.usingSavedKey && (!setup.apiKey.trim() || !!setup.keyError))}
            className="shrink-0 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            {setup.loadingModels ? <CircleNotch size={16} className="animate-spin" aria-label="Conferindo" /> : "Conferir"}
          </button>
        </div>
        {setup.keyError && (
          <p id={`${fieldId}-error`} className="text-xs text-destructive">
            {setup.keyError}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          A chave fica guardada criptografada e nunca volta para o app. O uso é cobrado pelo provedor, na sua conta.
        </p>
      </div>

      {setup.models && setup.models.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Modelo</p>
          <AppSelect
            value={setup.model}
            onChange={setup.setModel}
            options={setup.models.map((m) => ({ value: m, label: m }))}
            aria-label="Modelo"
          />
        </div>
      )}

      {setup.needsConsent && setup.models && setup.models.length > 0 && (
        <label className="flex items-start gap-3 text-sm">
          <Checkbox checked={setup.consent} onCheckedChange={(v) => setup.setConsent(v === true)} className="mt-0.5" />
          <span className="text-muted-foreground">
            Entendo que, ao conversar, os dados da conta que eu estiver usando (lançamentos, categorias, plano, objetivos)
            vão para {setup.info?.label ?? "o provedor escolhido"}, que pode tratá-los conforme as regras dele.
            {isCoupleAccount && " Na conta do casal, isso inclui os dados compartilhados pelos dois."}
          </span>
        </label>
      )}

      {setup.error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {setup.error}
        </p>
      )}
    </div>
  )
}
