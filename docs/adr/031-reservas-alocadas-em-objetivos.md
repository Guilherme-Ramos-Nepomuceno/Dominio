# ADR-031: Reservas separadas para objetivos

- **Data**: 2026-11-18
- **Revisado**: 2026-12-06
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: reservas, objetivos, ui
- **Repositórios**: destinne (tela e lib) e destinne-api (modelo, regra e migração)

## Contexto e problema

Reservas (`SavingsGoal`) e objetivos (`Goal`) eram duas entidades sem relação. O progresso de um objetivo era um número digitado à mão (`currentAmount`). Assim, a pessoa não via nos objetivos de onde vinha o dinheiro, nem se ele já existia numa reserva. A tela de objetivos usava o desenho antigo, fora da página corrida (ADR-013) e dos componentes únicos de formulário (ADR-016).

## Opções consideradas

- **Reserva ligada a um objetivo só** (campo `goalId` na reserva). É mais simples, mas não cobre a reserva de emergência que também ajuda outro objetivo.
- **O objetivo guarda o próprio valor, e a reserva só alimenta.** Duplica a fonte de verdade e deixa o número do objetivo descolado do saldo real.
- **O front manda o progresso.** Descartada: o valor precisa bater com o saldo da reserva, e quem confere isso é a API.
- **Uma reserva separada para vários objetivos** (escolhida).

## Decisão

### A reserva é a ponte entre o dinheiro e o objetivo

- **Uma reserva pode ser separada para vários objetivos.** A separação fica numa tabela própria, `GoalAllocation` (objetivo, reserva, valor), com unicidade por par.
- **O que a reserva não separou é livre** e não aparece em nenhum objetivo.
- **O progresso do objetivo é a soma das separações.** O campo `Goal.currentAmount` do banco não é lido nem escrito, e o front não envia progresso.
- **O valor da separação é absoluto**: "quanto desta reserva vai para este objetivo". Zero desfaz a separação. Assim, editar não soma duas vezes.
- **Apagar um objetivo** desfaz a separação, e o dinheiro continua na reserva.
- **Apagar uma reserva** remove as separações dela (cascata), e o objetivo perde esse valor.

### Teto da separação

- **A soma das separações de uma reserva não passa do saldo dela.** Um pedido explícito que passe disso recebe 400, com o livre na mensagem. Isso vale para separar mais e também para editar o saldo abaixo do separado.
- **Quando o saldo cai sem a pessoa pedir**, por resgate ou queda no banco, ou com uma retirada registrada, as separações são reduzidas na proporção, com aviso. Essa regra está no [ADR-033](033-composicao-do-saldo-das-reservas.md).

### Tela de objetivos

- **Página corrida (ADR-013).** No destaque, o total separado para objetivos, com "R$ X ainda livres nas suas reservas" logo abaixo.
- **Cada objetivo** mostra o progresso, numa barra neutra que só fica verde com a meta alcançada. Abaixo, aparecem as reservas de onde vem o dinheiro.
- **Formulário e separação em `FormSheet` (ADR-016).** O seletor de reserva mostra o livre de cada uma. Ao criar um objetivo, o formulário já pergunta de onde vem o dinheiro ([ADR-032](032-reserva-por-grupo-sem-cartao.md)).
- **Lógica pura em `lib/goal-allocation.ts`** (ADR-022).

O grupo da reserva está no [ADR-032](032-reserva-por-grupo-sem-cartao.md). O saldo e a composição dele estão no [ADR-033](033-composicao-do-saldo-das-reservas.md).

## Confirmação

- O teto é validado na API.
- O cálculo do front tem teste em `lib/__tests__/goal-allocation.test.ts`.

## Consequências

### Positivas

- O número do objetivo é sempre a soma do dinheiro real separado para ele, sem digitar nada.
- A mesma reserva atende vários objetivos sem contar o dinheiro duas vezes.

### Negativas

- **O progresso manual antigo não migrou.** O valor digitado nos objetivos que já existiam deixou de aparecer. Quem tinha valor manual precisa separá-lo de uma reserva: não há como saber de qual reserva o dinheiro veio.
- Há uma tabela e uma regra a mais para manter: o teto da reserva.

## Links

- [ADR-013](013-pagina-corrida-sem-cartoes.md), [ADR-016](016-componentes-de-formulario-unicos.md), [ADR-022](022-logica-pura-testavel-e-mvvm.md), [ADR-032](032-reserva-por-grupo-sem-cartao.md), [ADR-033](033-composicao-do-saldo-das-reservas.md)
- [ADR-024](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/024-migrations-somente-aditivas.md)
