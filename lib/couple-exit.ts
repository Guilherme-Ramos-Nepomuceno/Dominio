// Sair do casal, sozinho ou ao excluir a conta (PRD-002, seções 5.4 e 5.5): o
// que a pessoa precisa saber antes de confirmar. Espelha a regra da API
// (leaveFamilyInTx): quem sai deixa a conta do casal com quem fica; o último a
// sair leva a conta do casal junto. Lógica pura, sem aliases "@/", para rodar
// no test runner do Node.

interface Member {
  id: string
  name: string | null
  email: string
  accountType: "PERSONAL" | "COUPLE"
}

export type CoupleOutcome =
  | { kind: "none" }
  | { kind: "leaves"; partnerName: string; hasCoupleAccount: boolean }
  | { kind: "deletes-couple" }

export function coupleOutcome(members: Member[] | undefined, userId: string): CoupleOutcome {
  const list = members ?? []
  const partner = list.find((m) => m.accountType === "PERSONAL" && m.id !== userId)
  const hasCoupleAccount = list.some((m) => m.accountType === "COUPLE")
  if (partner) return { kind: "leaves", partnerName: partner.name || partner.email, hasCoupleAccount }
  if (hasCoupleAccount) return { kind: "deletes-couple" }
  return { kind: "none" }
}

// Texto da exclusão da conta.
export function coupleOutcomeText(outcome: CoupleOutcome): string | null {
  switch (outcome.kind) {
    case "leaves":
      return outcome.hasCoupleAccount
        ? `Você sai do casal. ${outcome.partnerName} deixa de ver seus dados, e a conta do casal fica com ${outcome.partnerName}.`
        : `Você sai do casal, e ${outcome.partnerName} deixa de ver seus dados.`
    case "deletes-couple":
      return "A conta do casal também é apagada, porque você é a última pessoa nela."
    case "none":
      return null
  }
}

// Texto da confirmação de "Sair do casal". Nulo quando não há casal.
export function leaveCoupleText(outcome: CoupleOutcome): string | null {
  switch (outcome.kind) {
    case "leaves":
      return outcome.hasCoupleAccount
        ? `${outcome.partnerName} deixa de ver seus dados e você deixa de ver os dele, na hora. A conta do casal fica com ${outcome.partnerName}, e você perde o acesso a ela. Seus dados pessoais continuam com você.`
        : `${outcome.partnerName} deixa de ver seus dados e você deixa de ver os dele, na hora. Seus dados pessoais continuam com você.`
    case "deletes-couple":
      return "A conta do casal é apagada, com tudo o que está nela, porque você é a última pessoa nela. Seus dados pessoais continuam com você."
    case "none":
      return null
  }
}
