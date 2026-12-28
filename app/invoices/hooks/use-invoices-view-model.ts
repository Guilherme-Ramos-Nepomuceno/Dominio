"use client"

import { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react"
import { useQueries, useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { markTransactionAsPaid, cancelTransaction, getInvoice, updateInvoiceDates, moveTransactionInvoice, mergeManualWithBank, dismissManualBankMatch } from "@/lib/storage"
import { queryKeys } from "@/lib/query-client"
import { useCardsQuery, useCategoriesQuery, useManualBankMatchesQuery, useTransactionsQuery } from "@/hooks/queries"
import { getInvoiceMonth } from "@/lib/date-utils"
import { useSelectedMonth } from "@/lib/selected-month-context"
import type { Card, Transaction, Category, Invoice, ManualBankMatch } from "@/lib/types"
import { effectiveTransactionType, findCategory } from "@/lib/category-utils"
import { countsAsInvoiceRefund, countsInInvoice, invoiceTotal, openInvoiceMonthKey, sumAmounts } from "@/lib/card-invoice"
import { useToast } from "@/hooks/use-toast"

// Referências estáveis para "ainda sem dado" — um [] novo a cada render
// invalidaria os useMemo abaixo.
const NO_CARDS: Card[] = []
const NO_TRANSACTIONS: Transaction[] = []
const NO_CATEGORIES: Category[] = []
const NO_MATCHES: ManualBankMatch[] = []

// Junta as faturas de cada cartão por id. Fora do componente para o `combine`
// do useQueries ser estável (senão recalcula a cada render). Fatura que falhou
// só fica de fora — o cartão continua pelo cálculo padrão (dia de fechamento).
function combineInvoices(results: UseQueryResult<Invoice>[]): Record<string, Invoice> {
    const byCard: Record<string, Invoice> = {}
    for (const r of results) if (r.data) byCard[r.data.cardId] = r.data
    return byCard
}

export function useInvoicesViewModel() {
    const { selectedMonth, setSelectedMonth, currentMonth } = useSelectedMonth()
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
    const [partialAmount, setPartialAmount] = useState("")
    const [isPaying, setIsPaying] = useState(false)
    const [isMoving, setIsMoving] = useState(false)
    const [busyMatchId, setBusyMatchId] = useState<string | null>(null)
    const { toast } = useToast()
    const queryClient = useQueryClient()

    // Tudo do cache: pagar, cancelar, mover de fatura etc. avisam o domínio e
    // as consultas (inclusive as faturas) se atualizam sozinhas.
    const cardsQuery = useCardsQuery()
    const transactionsQuery = useTransactionsQuery()
    const categoriesQuery = useCategoriesQuery()
    const allCards = cardsQuery.data ?? NO_CARDS
    const cards = useMemo(() => allCards.filter((c) => c.hasCredit), [allCards])
    const transactions = transactionsQuery.data ?? NO_TRANSACTIONS
    const categories = categoriesQuery.data ?? NO_CATEGORIES
    // Só no primeiro carregamento — revalidação em segundo plano não volta o skeleton.
    const loading = cardsQuery.isPending || transactionsQuery.isPending || categoriesQuery.isPending
    // A gravação já disparou a revalidação; pagar/mover espera ela terminar
    // antes de liberar o botão (cancelRefetch: false pega carona na mesma
    // busca) — senão dava para pagar de novo o que acabou de ser pago.
    const refetchTransactions = transactionsQuery.refetch
    const waitForFreshTransactions = () => refetchTransactions({ cancelRefetch: false })

    useEffect(() => {
        if (selectedCardId === null && cards.length > 0) {
            // Vindo de Cartões (?card=id), abre direto naquele cartão.
            const fromUrl = new URLSearchParams(window.location.search).get("card")
            setSelectedCardId(cards.some((c) => c.id === fromUrl) ? fromUrl : cards[0].id)
        }
    }, [cards, selectedCardId])

    // Vindo de Cartões (?month=AAAA-MM): abre na fatura aberta do cartão, que
    // pode ser a do mês seguinte (cartão que já fechou este mês). O mês
    // escolhido vale pro app todo, então ao sair volta o que estava — a não
    // ser que a pessoa tenha trocado o mês aqui de propósito.
    const monthRef = useRef(selectedMonth)
    // Se o mês virou com a tela aberta, o que estava antes já venceu.
    const currentMonthRef = useRef(currentMonth)
    useLayoutEffect(() => {
        monthRef.current = selectedMonth
        currentMonthRef.current = currentMonth
    })
    useEffect(() => {
        const month = new URLSearchParams(window.location.search).get("month")
        if (!month || !/^\d{4}-\d{2}$/.test(month) || month === monthRef.current) return
        const previous = monthRef.current
        const openedIn = currentMonthRef.current
        setSelectedMonth(month)
        return () => {
            if (monthRef.current === month && currentMonthRef.current === openedIn) setSelectedMonth(previous)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Pelo menu (sem ?month=), a tela também abre na fatura aberta do cartão
    // mostrado: em novembro, um cartão que fecha dia 1 já está na fatura de
    // dezembro. Vale só nesta tela — ao sair volta o mês que estava, a não ser
    // que a pessoa tenha trocado o mês aqui de propósito.
    const appliedOpenMonth = useRef<{ month: string; previous: string; openedIn: string } | null>(null)
    const openMonthHandled = useRef(false)
    useEffect(() => {
        if (openMonthHandled.current || cards.length === 0 || selectedCardId === null) return
        openMonthHandled.current = true
        if (new URLSearchParams(window.location.search).get("month")) return
        const card = cards.find((c) => c.id === selectedCardId)
        const month = card?.openInvoice ? openInvoiceMonthKey(card.openInvoice) : null
        if (!month || month === monthRef.current) return
        appliedOpenMonth.current = { month, previous: monthRef.current, openedIn: currentMonthRef.current }
        setSelectedMonth(month)
    }, [cards, selectedCardId, setSelectedMonth])
    useEffect(
        () => () => {
            const applied = appliedOpenMonth.current
            if (applied && monthRef.current === applied.month && currentMonthRef.current === applied.openedIn) {
                setSelectedMonth(applied.previous)
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [],
    )

    // A fatura REAL de cada cartão nesse mês (pode ter sido editada individualmente,
    // diferente do padrão do cartão) — uma consulta por cartão+mês, em cache.
    const [invoiceYear, invoiceMonth] = selectedMonth.split("-").map(Number)
    const invoicesByCard = useQueries({
        queries: cards.map((card) => ({
            queryKey: queryKeys.invoice(card.id, invoiceYear, invoiceMonth),
            queryFn: () => getInvoice(card.id, invoiceYear, invoiceMonth),
        })),
        combine: combineInvoices,
    })

    const getFormattedMonthTitle = (monthStr: string) => {
        if (!monthStr) return ""
        const [year, month] = monthStr.split("-").map(Number)
        const date = new Date(year, month - 1, 1, 12, 0, 0)
        return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    }

    // --- NOVA LÓGICA: PROJEÇÃO DE PARCELAS ---
    const cardInvoices = useMemo(() => {
        return cards.map((card) => {
            // 1. Filtra transações deste cartão que são despesas (exclui canceladas).
            // Em cartão combinado (crédito+débito), só a perna crédito compõe a
            // fatura — exige a tag explícita "credit", não só "diferente de
            // debit": uma transação sem paymentMethod (ex: transferência lançada
            // manualmente pelo /transfer, sem passar pelo fluxo de cartão) não é
            // fatura de cartão nenhuma e não pode contar aqui só por omissão.
            const cardTransactions = transactions.filter(
                (t) =>
                    t.cardId === card.id &&
                    t.status !== "cancelled" &&
                    // Sem categoria também entra na fatura (tipo da própria transação).
                    effectiveTransactionType(categories, t) === "expense" &&
                    (!card.hasDebit || t.paymentMethod === "credit")
            )

            const realInvoice = invoicesByCard[card.id]
            const inThisInvoice = (t: Transaction) =>
                t.invoiceId ? (realInvoice ? t.invoiceId === realInvoice.id : getInvoiceMonth(t.date, card.closingDate) === selectedMonth) : getInvoiceMonth(t.date, card.closingDate) === selectedMonth

            // 2. Processa as transações para o mês selecionado — cada parcela já é
            // sua própria transação, com data e valor corretos (addTransaction já
            // cria uma linha por parcela). Transações novas já têm invoiceId
            // atribuído (respeita edição manual da fatura, ou "mover para fatura
            // seguinte/anterior"); lançamentos antigos sem invoiceId caem no
            // cálculo pelo dia de fechamento do cartão, como antes.
            const monthTransactions: any[] = cardTransactions.filter(inThisInvoice)

            // Cartão ligado ao banco: lançamento manual aparece, mas fica fora
            // do total (a fonte da fatura é o banco — somar contaria duas vezes).
            const counted = monthTransactions.filter((t) => countsInInvoice(card, t))
            // Ligado ao banco: estorno do banco desconta e as parcelas que o banco
            // ainda não mandou entram como previstas — a mesma conta do "a pagar"
            // da tela de Cartões (e da fatura que o banco mostra).
            const refunds = card.bank?.credit
                ? transactions.filter(
                      (t) =>
                          t.cardId === card.id &&
                          t.status !== "cancelled" &&
                          effectiveTransactionType(categories, t) === "income" &&
                          (!card.hasDebit || t.paymentMethod === "credit") &&
                          inThisInvoice(t) &&
                          countsAsInvoiceRefund(card, t, findCategory(categories, t.categoryId)),
                  )
                : []
            const projected = card.bank?.credit && !realInvoice?.bank ? (realInvoice?.projectedInstallments ?? []) : []
            const totalInvoice = invoiceTotal({ purchases: sumAmounts(counted), refunds: sumAmounts(refunds), projected: sumAmounts(projected) })
            const pendingTransactions = counted.filter(t => t.status === "pending")
            const totalPending = pendingTransactions.reduce((sum, t) => sum + t.amount, 0)
            const manualExcluded = monthTransactions.length - counted.length
            // Fatura aberta: o que ainda está na revisão do banco também vai ser cobrado.
            const awaitingReview = card.openInvoice && openInvoiceMonthKey(card.openInvoice) === selectedMonth ? card.openInvoice.awaitingReview : 0

            return {
                card,
                invoice: realInvoice,
                transactions: monthTransactions
                    .map((t) => (countsInInvoice(card, t) ? t : { ...t, outOfTotal: true }))
                    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
                pendingTransactions,
                total: totalInvoice,
                totalPending: totalPending,
                manualExcluded,
                awaitingReview,
                refunds,
                projected,
                projectedTotal: sumAmounts(projected),
            }
        })
    }, [cards, transactions, categories, selectedMonth, invoicesByCard])

    const selectedInvoice = cardInvoices.find((inv) => inv.card.id === selectedCardId)

    // "É a mesma compra?" do cartão selecionado (só cartão ligado ao banco).
    const selectedBankLinked = !!cards.find((c) => c.id === selectedCardId)?.bank?.credit
    const bankMatchesEnabled = !!selectedCardId && selectedBankLinked
    const bankMatchesQuery = useManualBankMatchesQuery(selectedCardId ?? "", { enabled: bankMatchesEnabled })
    const bankMatches = bankMatchesEnabled ? (bankMatchesQuery.data ?? NO_MATCHES) : NO_MATCHES

    // "É a mesma": a compra do banco fica com o nome e a categoria do
    // lançamento à mão, que some (com as outras parcelas dele).
    const handleMergeMatch = async (match: ManualBankMatch) => {
        if (busyMatchId) return
        setBusyMatchId(match.manual.id)
        try {
            const result = await mergeManualWithBank(match.manual.id, match.bank.id)
            toast({
                title: "Compras juntadas",
                description: result.removed > 1
                    ? `As ${result.removed} parcelas lançadas à mão viraram as do banco, com o nome "${match.manual.description}".`
                    : `"${match.manual.description}" agora é a compra do banco.`,
                variant: "success",
            })
        } catch (error: any) {
            toast({ title: "Não foi possível juntar", description: error?.message, variant: "destructive" })
        } finally {
            setBusyMatchId(null)
        }
    }

    const handleDismissMatch = async (match: ManualBankMatch) => {
        // Some da lista na hora (cópia nova no cache, nunca alterar a lista no
        // lugar); a invalidação depois da gravação confirma com o servidor.
        if (selectedCardId) {
            queryClient.setQueryData<ManualBankMatch[]>(queryKeys.manualBankMatches(selectedCardId), (prev) =>
                prev?.filter((m) => m.manual.id !== match.manual.id),
            )
        }
        await dismissManualBankMatch(match.manual.id, match.bank.id).catch(() => {})
    }

    const handleUpdateInvoiceDates = async (updates: { closingDate?: string; dueDate?: string }) => {
        if (!selectedCardId) return
        const [year, month] = selectedMonth.split("-").map(Number)
        const updated = await updateInvoiceDates(selectedCardId, year, month, updates)
        // Mostra a data nova já; a invalidação (domínio "cards") revalida depois.
        queryClient.setQueryData(queryKeys.invoice(selectedCardId, year, month), updated)
    }

    const handleMoveTransaction = async (transactionId: string, direction: "next" | "previous") => {
        if (isMoving) return
        setIsMoving(true)
        try {
            await moveTransactionInvoice(transactionId, direction)
            await waitForFreshTransactions()
        } finally {
            setIsMoving(false)
        }
    }

    const handlePayFull = async () => {
        if (isPaying || !selectedInvoice || selectedInvoice.pendingTransactions.length === 0) return

        if (confirm(`Deseja pagar o restante da fatura de R$ ${selectedInvoice.totalPending.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}?`)) {
            setIsPaying(true)
            try {
                for (const transaction of selectedInvoice.pendingTransactions) {
                    await markTransactionAsPaid(transaction.id, selectedCardId || undefined)
                }
                await waitForFreshTransactions()
                setPartialAmount("")
            } finally {
                setIsPaying(false)
            }
        }
    }

    const handlePayPartial = async () => {
        if (isPaying || !selectedInvoice || !partialAmount || selectedInvoice.pendingTransactions.length === 0) return

        const amount = Number.parseFloat(partialAmount.replace(/\./g, "").replace(",", "."))
        if (isNaN(amount) || amount <= 0 || amount > selectedInvoice.totalPending) {
            alert("Valor inválido para pagamento parcial")
            return
        }

        let remaining = amount
        const transactionsToPay: string[] = []

        for (const transaction of selectedInvoice.pendingTransactions) {
            if (remaining >= transaction.amount) {
                transactionsToPay.push(transaction.id)
                remaining -= transaction.amount
            } else {
                break
            }
        }

        if (
            transactionsToPay.length > 0 &&
            confirm(`Pagar ${transactionsToPay.length} transações?`)
        ) {
            setIsPaying(true)
            try {
                for (const id of transactionsToPay) {
                    await markTransactionAsPaid(id, selectedCardId || undefined)
                }
                await waitForFreshTransactions()
                setPartialAmount("")
            } finally {
                setIsPaying(false)
            }
        }
    }

    const handleCancelTransaction = async (transactionId: string) => {
        if (confirm("Deseja cancelar esta transação?")) {
            await cancelTransaction(transactionId)
        }
    }

    const handlePartialAmountChange = (value: string) => {
        const rawValue = value.replace(/\D/g, "")
        const formatted = (Number.parseInt(rawValue || "0") / 100).toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })
        setPartialAmount(formatted)
    }

    return {
        loading,
        isPaying,
        isMoving,
        cards,
        selectedMonth,
        setSelectedMonth,
        selectedCardId,
        setSelectedCardId,
        partialAmount,
        setPartialAmount,
        categories,
        allTransactions: transactions,
        getFormattedMonthTitle,
        cardInvoices,
        selectedInvoice,
        handlePayFull,
        handlePayPartial,
        handleCancelTransaction,
        handlePartialAmountChange,
        handleUpdateInvoiceDates,
        handleMoveTransaction,
        bankMatches,
        busyMatchId,
        handleMergeMatch,
        handleDismissMatch,
    }
}
