"use client"

import { FormSheet, SheetPrimaryButton, UnderlineInput } from "@/components/ui/form-sheet"
import type { useDeleteAccount } from "../hooks/use-delete-account"

const WHAT_GOES = [
    "Lançamentos, cartões, faturas e categorias",
    "Planos do mês, desejos, reservas e objetivos",
    "Regras, preferências e avisos",
    "A conexão com o banco. O Destinne também tenta desligar a conexão na sua conta da Pluggy.",
]

// Folha de confirmação da exclusão: diz o que some, o que acontece com o
// casal e pede a senha. Sem senha, o botão não envia.
export function DeleteAccountSheet({ vm }: { vm: ReturnType<typeof useDeleteAccount> }) {
    if (!vm.open) return null

    return (
        <FormSheet
            title="Excluir minha conta"
            onClose={vm.closeSheet}
            onSubmit={vm.confirm}
            footer={
                <SheetPrimaryButton tone="destructive" disabled={vm.deleting || !vm.password}>
                    {vm.deleting ? "Excluindo..." : "Excluir minha conta para sempre"}
                </SheetPrimaryButton>
            }
        >
            <div className="space-y-3">
                <p className="text-base font-semibold text-foreground">Isto apaga, de vez:</p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {WHAT_GOES.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
                {vm.coupleNote && <p className="text-sm text-foreground">{vm.coupleNote}</p>}
                <p className="text-sm font-medium text-expense">Não dá para desfazer.</p>
            </div>

            <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">Digite sua senha para confirmar</span>
                <UnderlineInput
                    type="password"
                    autoComplete="current-password"
                    value={vm.password}
                    onChange={(e) => vm.setPassword(e.target.value)}
                    autoFocus
                    aria-invalid={!!vm.error}
                    aria-describedby={vm.error ? "delete-account-error" : undefined}
                />
                {vm.error && (
                    <span id="delete-account-error" role="alert" className="block text-xs text-expense">
                        {vm.error}
                    </span>
                )}
            </label>
        </FormSheet>
    )
}
