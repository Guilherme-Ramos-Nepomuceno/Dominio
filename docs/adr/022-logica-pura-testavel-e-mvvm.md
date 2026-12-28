# ADR-022: Lógica pura em `lib/` testada com `node --test`, telas em view-model + view

- **Data**: 2026-11-05
- **Revisado**: 2026-12-06
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: arquitetura, testes

## Contexto e problema

As regras de dinheiro (limite do dia, divisão do casal, bússola, contas a pagar, parcelas) são o ponto onde um erro custa mais caro, e cresciam dentro dos componentes React, onde não dá para testar sem montar a tela. O projeto não tem Jest nem Vitest no front, e o Next.js desta versão tem convenções próprias, que mudam com frequência.

## Opções consideradas

- Funções puras em `lib/*.ts`, sem alias `@/`, testadas com o test runner nativo do Node
- Adicionar Vitest e React Testing Library ao front
- Manter a lógica nos componentes e testar só manualmente

## Decisão

- Cálculo e regra de negócio ficam em `lib/*.ts` como funções puras: sem React, sem `fetch` e sem alias `@/`, para o Node importar direto. Exemplos: `home.ts`, `recurring.ts`, `couple-split.ts`, `compass.ts`, `pending.ts`, `week.ts`, `wins.ts`.
- Os testes ficam em `lib/__tests__/*.test.ts` e rodam com `npm test` (`node --no-warnings --test`).
- Cada tela segue o padrão MVVM: `use-*-view-model.ts` busca os dados e guarda o estado, e `*-view.tsx` só desenha.
- O CI roda tipos, testes, débito técnico ([ADR-035](035-checagem-de-debito-tecnico-no-ci.md)), build e E2E em todo PR. Os commits seguem o [ADR-037](037-fluxo-de-commits-e-prs.md).

### Consequências positivas

- As regras são testadas em milissegundos, sem navegador.
- Quando o backend repete um cálculo, como o limite da semana, as duas versões podem ser comparadas com os mesmos casos.

### Consequências negativas

- Não há teste de componente. A interface é coberta pelo E2E com Playwright (`e2e/`, contra a pilha local com API e banco) e pelo quadro das telas (`npm run telas`), que compara prints.
- A regra "sem alias" é fácil de esquecer, e o erro só aparece ao rodar os testes.

## Links

- [ADR-017](017-bussola-no-lugar-de-estatisticas.md), [ADR-019 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/019-divisao-das-contas-do-casal.md)
