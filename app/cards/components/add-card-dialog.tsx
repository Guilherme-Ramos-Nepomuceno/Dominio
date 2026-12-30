"use client"

import { addCard } from "@/lib/storage"
import type { Card } from "@/lib/types"
import { CardFormSheet } from "./card-form-sheet"

interface AddCardDialogProps {
  isOpen: boolean
  onClose: () => void
  // Recebe o cartão recém-criado — útil pra quem abriu o diálogo já sabendo o
  // que vai fazer com ele (ex: selecioná-lo automaticamente em algum picker).
  onSuccess: (card: Card) => void
  // Cadastro já preenchido (ex: com os dados do banco) e o aviso que o explica.
  initial?: Partial<Card>
  note?: string
}

export function AddCardDialog({ isOpen, onClose, onSuccess, initial, note }: AddCardDialogProps) {
  if (!isOpen) return null
  return (
    <CardFormSheet
      mode="new"
      initial={initial}
      note={note}
      onClose={onClose}
      onSubmit={async (values) => {
        const created = await addCard(values)
        onSuccess(created)
      }}
    />
  )
}
