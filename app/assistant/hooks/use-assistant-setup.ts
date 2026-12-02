"use client"

import { useCallback, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { checkApiKey, normalizeApiKey, type AiProviderId, type AssistantStatus } from "@/lib/assistant"
import { deleteAssistantConnection, listAssistantModels, saveAssistantConnection } from "@/lib/assistant-api"

// Formulário da chave: escolher provedor, colar a chave, buscar os modelos
// que ela alcança (isso já confere a chave), escolher um e aceitar o envio
// dos dados. Editando, dá para trocar só o modelo sem colar a chave de novo.
export function useAssistantSetup(status: AssistantStatus | undefined, onSaved: () => void) {
  const connection = status?.connection ?? null
  const [provider, setProvider] = useState<AiProviderId>(connection?.provider ?? "ANTHROPIC")
  const [apiKey, setApiKey] = useState("")
  // Modelos de uma chave nova (conferida no botão "Conferir").
  const [newKeyModels, setNewKeyModels] = useState<string[] | null>(null)
  const [chosenModel, setChosenModel] = useState("")
  const [consent, setConsent] = useState(false)
  const [checkingKey, setCheckingKey] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const info = useMemo(() => status?.providers.find((p) => p.id === provider), [status, provider])
  const usingSavedKey = !!connection && connection.provider === provider && !normalizeApiKey(apiKey)
  const keyError = checkApiKey(provider, apiKey)

  // Editando o mesmo provedor: os modelos vêm da chave já salva.
  const savedModels = useQuery({
    queryKey: ["assistant", "models", provider, connection?.updatedAt ?? null],
    queryFn: () => listAssistantModels(provider),
    enabled: usingSavedKey,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const models = usingSavedKey ? (savedModels.data ?? null) : newKeyModels
  const pickDefault = useCallback(
    (list: string[] | null) => {
      if (!list || list.length === 0) return ""
      if (connection?.provider === provider && list.includes(connection.model)) return connection.model
      if (info?.defaultModel && list.includes(info.defaultModel)) return info.defaultModel
      return list[0]
    },
    [connection, provider, info],
  )
  const model = chosenModel && models?.includes(chosenModel) ? chosenModel : pickDefault(models)
  const loadingModels = checkingKey || (usingSavedKey && savedModels.isFetching)
  const savedModelsError = usingSavedKey && savedModels.error instanceof Error ? savedModels.error.message : null
  const emptyList = models !== null && models.length === 0 ? "Essa chave não tem nenhum modelo compatível com o assistente." : null

  const fetchModels = async () => {
    if (usingSavedKey) {
      void savedModels.refetch()
      return
    }
    setError(null)
    setCheckingKey(true)
    try {
      setNewKeyModels(await listAssistantModels(provider, normalizeApiKey(apiKey)))
    } catch (e) {
      setNewKeyModels(null)
      setError(e instanceof Error ? e.message : "Não foi possível conferir a chave.")
    } finally {
      setCheckingKey(false)
    }
  }

  const changeProvider = (next: AiProviderId) => {
    setProvider(next)
    setApiKey("")
    setNewKeyModels(null)
    setChosenModel("")
    setError(null)
  }

  const changeKey = (value: string) => {
    setApiKey(value)
    setNewKeyModels(null)
    setChosenModel("")
    setError(null)
  }

  // Chave nova sempre pede o aceite de novo (pode ser outro provedor).
  const needsConsent = !usingSavedKey
  const canSave = !!model && !saving && !loadingModels && (!needsConsent || consent) && (usingSavedKey || (!!normalizeApiKey(apiKey) && !keyError))

  const save = async () => {
    if (!canSave) return
    setSaving(true)
    setError(null)
    try {
      await saveAssistantConnection({ provider, model, ...(usingSavedKey ? {} : { apiKey: normalizeApiKey(apiKey) }) })
      setApiKey("")
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.")
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    setSaving(true)
    try {
      await deleteAssistantConnection()
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível remover.")
    } finally {
      setSaving(false)
    }
  }

  return {
    providers: status?.providers ?? [],
    connection,
    provider,
    info,
    changeProvider,
    apiKey,
    changeKey,
    keyError,
    usingSavedKey,
    models,
    model,
    setModel: setChosenModel,
    fetchModels,
    loadingModels,
    needsConsent,
    consent,
    setConsent,
    canSave,
    saving,
    save,
    remove,
    error: error ?? savedModelsError ?? emptyList,
  }
}

export type AssistantSetup = ReturnType<typeof useAssistantSetup>
