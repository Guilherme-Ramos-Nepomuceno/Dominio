# ADR-038: Entrada no Destinne: página pública, demo, aceite e primeiro uso guiado

- **Data**: 2026-12-06
- **Revisado**: 2026-12-28
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: produto, onboarding, demo, ui
- **Repositórios**: destinne + destinne-api

## Contexto e problema

O Destinne vai ser divulgado no LinkedIn, e quem chega tem perfis diferentes: quem só quer ver (recrutador, dev), quem vai criar conta, quem já usa e volta, e a conta nova, sem dados. Antes, `/` era a home do app, ver o produto exigia lançar as próprias finanças, a conta nova via telas vazias, o onboarding ficava em telas separadas que a pessoa pulava, e o cadastro não pedia aceite de termos.

## Fatores de decisão

- Dá para experimentar sem entregar dados pessoais.
- A vitrine não atrapalha quem já usa.
- A conta nova aprende na tela real, e não num tutorial à parte.
- A LGPD vale desde o primeiro cadastro de outra pessoa.

## Opções consideradas

- **Demo**:
  - uma conta compartilhada: pode ser vandalizada, e um visitante vê o que o outro mexeu;
  - só prints ou vídeo: não deixa mexer;
  - **uma conta própria e descartável por visitante** (escolhida).
- **Primeiro uso**:
  - telas de onboarding separadas, como era: a pessoa pula e esquece;
  - **guiado na tela real, com partes que se desbloqueiam conforme os dados chegam** (escolhida).
- **Página pública**:
  - numa rota própria, com `/` continuando como o app;
  - **`/` pública e o app em `/inicio`** (escolhida): o link que circula é a raiz, e o PWA instalado não passa por ela.

## Decisão

### Onde cada pessoa chega

| Quem | Onde cai |
| --- | --- |
| Visitante sem conta | `/`, a página pública: sai pronta do servidor, sem JavaScript, e tem prévia Open Graph. Mostra "Ver demo", "Criar conta grátis" e o selo "Gratuito durante o beta". |
| Quem já entrou neste navegador e saiu | `/` leva ao login. A marca fica no navegador: é gravada no login, no cadastro e no logout, o demo não conta, e excluir a conta apaga a marca. |
| Quem está logado e abre `/` | `/inicio`, sem a página pública piscar antes. |
| Quem está no demo e abre `/` | A página pública, com "Abrir o app". |
| PWA instalado | `/inicio` (`start_url`). O instalado antes da página pública ainda abre em `/`, e cai na regra de quem está logado. |

O topo da página usa a assinatura da marca ([ADR-030](030-identidade-da-marca.md)).

### Demo

- **Conta própria.** Cada visitante ganha uma conta (`POST /auth/demo`) com o casal fictício Ana e Bruno. Os dados de três meses são montados a partir de hoje (`buildDemoData(today)`, determinística).
- **Vida útil.** A conta some em 24 h: o token vale 24 h, e a faxina do job ([ADR-039](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/039-dados-de-quem-usa.md)) apaga a conta, o casal e a família fictícios.
- **Bloqueios na API** (`noDemo`), não só no front: escritas no banco (Pluggy), push, importação, convite, casal, sair do casal, troca de e-mail e senha, e o assistente ([ADR-036](036-assistente-com-ia-e-conexao-por-mcp.md)). As leituras continuam abertas.
- **Faixa em todas as telas**, com "Criar minha conta". Os dados do demo não migram para a conta nova.
- **Métricas.** A conta demo não grava evento, e o admin ignora `isDemo`. A conversão (`demo_converted`) é gravada pela conta nova.
- **Proteção.** Limite de chamadas por IP e teto de contas demo vivas (`DEMO_MAX_LIVE`), com mensagem amigável quando o teto é atingido.
- **Sem aceite de termos**: a conta é fictícia e não guarda dado de ninguém.

### Cadastro e aceite

- **No cadastro**, uma caixa obrigatória com os links para `/termos` e `/privacidade`. A API recusa o cadastro sem aceite.
- **A versão dos termos** fica em `TERMS_VERSION`, no front (`lib/legal.ts`) e na API. Se a versão aceita é diferente da atual, o app pede o aceite antes de seguir. Isso vale para as contas antigas e para cada versão nova.
- **Os termos dizem "gratuito durante o beta"**: uma cobrança futura será avisada antes, e quem usa poderá exportar os dados e sair.

### Primeiro uso na tela real

- **Guiado na própria tela.** O componente fica em destaque, com um balão, e o passo avança por "Entendi" ou pela própria ação. Planejar tem o roteiro principal; Minha semana, Home e Caixa de entrada têm roteiros curtos.
- **Um roteiro por visita**, para não empilhar dicas.
- **O progresso fica na API** (`/guide`), por pessoa (quem fez login, não a conta ativa), e vale em todos os aparelhos. Configurações → Dicas das telas revê as dicas sem mexer no progresso.
- **Partes que dependem de dados** ficam bloqueadas e mostram o que falta ("1 de 3 dias com gasto"). Desbloqueiam com uma animação, uma vez só, e o que já foi liberado não volta a bloquear (`lib/unlocks.ts`).
- **Seção sem dado** mostra um exemplo apagado, com o selo "Exemplo" e o atalho para registrar (`lib/samples.ts`).

Para quem chega sem banco conectado, a tela do banco segue o [ADR-025](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/025-conexao-pluggy-pelo-widget-e-webhook.md).

## Confirmação

- **E2E**: `e2e/landing.spec.ts`, `e2e/demo.spec.ts` e `e2e/auth.spec.ts`.
- **Regras puras no front**: `lib/__tests__/legal.test.ts`, `entry.test.ts`, `unlocks.test.ts` e `samples.test.ts`.
- **Na API**: `demo.int.spec.ts`, com a montagem do demo testada em datas de borda.

## Consequências

### Positivas

- Dá para ver o produto inteiro sem cadastro e sem dados reais.
- As métricas do admin falam só de contas reais.
- A conta nova não vê tela vazia nem tutorial solto.

### Negativas

- Cada visitante do demo cria centenas de linhas. A faxina e o teto limitam o volume, mas vale acompanhar o tamanho do banco.
- Os prints da página pública (`public/landing/`) vêm do demo e envelhecem quando as telas mudam.
- A marca de "já entrou" fica no navegador: em outro navegador, ou numa aba anônima, a pessoa vê a página pública.
- Os termos e a política não passaram por advogado. Para um beta gratuito, o risco é aceito; antes de cobrar, precisam ser revisados.

## Links

- [ADR-030](030-identidade-da-marca.md), [ADR-036](036-assistente-com-ia-e-conexao-por-mcp.md)
- [ADR-009 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/009-eventos-de-produto-e-admin.md), [ADR-025 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/025-conexao-pluggy-pelo-widget-e-webhook.md), [ADR-039 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/039-dados-de-quem-usa.md)
