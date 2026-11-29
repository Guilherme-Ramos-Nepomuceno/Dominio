# PRD-002: Abrir o Domínio ao público (LGPD, demo, banco e página pública)

- **Data**: 2026-11-26
- **Status**: Aprovado (decisões da seção 8 fechadas em 2026-11-29). Fatias 1 a 7 prontas localmente, sem publicar
- **Autor**: Guilherme Ramos Nepomuceno
- **Repositórios**: Dominio (telas) e dominio-api (modelo e regras)
- **Relacionados**: [ADR-012](../adr/012-hospedagem-e-ordem-de-publicacao.md), [ADR-030](../adr/030-identidade-da-marca.md), [ADR-009 (dominio-api)](../../../dominio-api/docs/adr/009-eventos-de-produto-e-admin.md), [ADR-011 (dominio-api)](../../../dominio-api/docs/adr/011-endurecimento-de-seguranca-da-api.md), [ADR-019 (dominio-api)](../../../dominio-api/docs/adr/019-divisao-das-contas-do-casal.md), [ADR-024 (dominio-api)](../../../dominio-api/docs/adr/024-migrations-somente-aditivas.md), [ADR-025 (dominio-api)](../../../dominio-api/docs/adr/025-conexao-pluggy-pelo-widget-e-webhook.md), [ADR-026 (dominio-api)](../../../dominio-api/docs/adr/026-job-de-notificacoes-na-api-e-api-acordada.md)

## 1. Resumo

O Domínio é, antes de tudo, um portfólio: mostra como o autor constrói e mantém um sistema que ele mesmo usa. A divulgação vai acontecer no LinkedIn, e quem chegar por lá precisa encontrar um produto real, que trata bem os dados de quem se cadastra e que pode ser experimentado sem que a pessoa entregue as próprias finanças.

A cobrança fica de fora. Se o uso mostrar que existe demanda (seção 3), ela vira outro PRD.

Decisões deste PRD, na ordem de entrega:

1. **LGPD primeiro.** A lei vale a partir do primeiro cadastro de outra pessoa, cobrando ou não. A pessoa precisa conseguir excluir a conta, exportar os dados e sair do casal, e precisa aceitar termos e política que dizem a verdade sobre o que o sistema guarda.
2. **Modo demo com conta própria e descartável.** Cada visitante recebe uma conta fictícia, com três meses de histórico e um casal montado. A conta pode ser mexida à vontade e some sozinha depois de 24 horas.
3. **Banco: conexão direta em breve, credencial própria hoje.** A tela do banco e a página pública dizem com clareza que a conexão direta pelo Domínio está chegando. Quem já tem conta na Pluggy, ou quer criar uma, continua conectando pelo fluxo atual.
4. **Página pública só sobre o produto.** O "como foi construído" fica para o LinkedIn.
5. **"Gratuito durante o beta"** aparece desde o primeiro dia, para que uma cobrança futura não quebre uma promessa.

## 2. Problema (o que vimos no código hoje)

### 2.1 Excluir a conta existe só na API, e não está provado que funciona

- A rota `DELETE /users/me` existe ([user.service.ts](../../../dominio-api/src/services/user.service.ts)), mas o front **não tem botão** para chamá-la. Para a pessoa, não há como excluir a conta.
- Nenhum teste cobre essa exclusão.
- A exclusão depende do cascade do Prisma a partir do `User`. `Transaction.category` e `SavingsGoal.card` usam `Restrict`, e havia o risco de isso travar o cascade. **Validado em 2026-11-29:** não trava. Um teste de integração com dados em todas as tabelas prova que nenhuma linha sobra.
- **Falha de segurança achada na fatia 1:** a rota usava a conta ativa (`userId`), não quem fez login (`baseUserId`). Com o header `X-Account-Id` da conta do casal, um membro apagava a conta do casal inteira sem o outro saber.
- A conta do casal é um `User` à parte (`couple-<familyId>@internal.dominio.app`, `accountType: COUPLE`). Quando os dois membros excluem a conta, a conta do casal e a `Family` **continuam no banco para sempre**, com todos os lançamentos compartilhados.
- A conexão Pluggy é apagada do nosso banco, mas o webhook e os itens continuam registrados na aplicação Pluggy da pessoa.

### 2.2 Não dá para sair do casal

- Quem está numa família lê **todos os dados pessoais** do outro membro, só para leitura (`FamilyAccessService.canRead` e as rotas `/family/members/:userId/*`). Isso faz parte do produto (ADR-019), mas:
  - não existe rota nem tela para sair da família. Depois que entra, a pessoa só deixa de ser vista se excluir a conta;
  - o convite não avisa, com todas as letras, que a outra pessoa vai ver suas transações pessoais;
  - **achado na fatia 2:** abrir o link do convite já aceitava sozinho, sem nenhum toque. Só abrir o link compartilhava os dados pessoais, sem consentimento explícito.

### 2.3 Não há termos, política nem aceite

- O cadastro pede nome, e-mail e senha, e nada mais. Não há página de termos de uso nem de política de privacidade, e o `User` não guarda o aceite.
- Não há canal de contato para pedidos sobre dados pessoais.

### 2.4 Não há exportação dos dados

- A LGPD (art. 18) garante acesso e portabilidade, e hoje não existe exportação.

### 2.5 A sessão não pode ser revogada

- O token JWT vale 7 dias (`JWT_EXPIRES_IN`) e fica no `localStorage`. Sair do app só apaga o token no navegador.
- Trocar a senha ou excluir a conta não invalida tokens já emitidos. Um token vazado continua valendo até expirar.

### 2.6 Quem chega de fora não consegue experimentar

- Para ver o produto, a pessoa precisa criar conta e lançar as próprias finanças. Recrutador e dev não vão fazer isso.
- A conexão com o banco pede `clientId`/`clientSecret` da Pluggy ([lib/pluggy-credentials.ts](../../lib/pluggy-credentials.ts)). A tela não explica que existe outro caminho, nem que a conexão direta está nos planos.
- `/` é a home do app. Não existe página que explique o produto, e o link compartilhado no LinkedIn não tem prévia (imagem e descrição Open Graph).

### 2.7 O que já está bom

- O painel de admin mostra só o primeiro nome e o e-mail mascarado (`maskEmail`).
- Os eventos de produto nunca guardam valor nem descrição de transação ([lib/events.ts](../../lib/events.ts), validado no `EventController`).
- As credenciais Pluggy ficam criptografadas em repouso (AES-256-GCM).
- Não há log de corpo de requisição na API.
- A API é mantida acordada por um monitor externo ([ADR-026 (dominio-api)](../../../dominio-api/docs/adr/026-job-de-notificacoes-na-api-e-api-acordada.md)), então o primeiro clique de quem vem do LinkedIn não espera o Render acordar. Confirmar que o monitor está ativo antes de divulgar.

## 3. Objetivos e como medir

| Objetivo | Medida de sucesso |
| :--- | :--- |
| A pessoa controla os próprios dados | Excluir conta, exportar dados e sair do casal disponíveis em Configurações, sem pedir nada ao autor. |
| Excluir é excluir | Depois da exclusão, zero linhas ligadas ao usuário (teste de integração cobrindo pessoa sozinha, pessoa em casal e último membro do casal). |
| Aceite registrado | 100% das contas novas com `termsVersion` e `termsAcceptedAt`; contas antigas aceitam no próximo acesso. |
| Sessão revogável | Troca de senha e exclusão de conta invalidam tokens antigos (teste). |
| Experimentar sem cadastro | Do clique em "Ver demo" até a home com dados: menos de 3 s. |
| Demo não suja o produto | Zero contas demo nas métricas do admin; zero contas demo com mais de 24 h no banco. |
| Banco sem confusão | A tela do banco mostra a conexão direta como "em breve" e o fluxo da credencial própria como alternativa disponível hoje. |
| Link com prévia | O link da página pública mostra título, descrição e imagem no LinkedIn. |
| Saber se há demanda | Os sinais da seção 3.1 visíveis no painel de admin. |

### 3.1 Sinal de demanda (decide se vale abrir o PRD de cobrança)

Definido antes de divulgar, para a decisão não ficar no achismo:

- **Retenção:** contas reais (não demo) que **fecharam o 2º mês** (`month_closed`).
- **Interesse no banco:** cliques em "Me avise quando chegar" na conexão direta (evento novo `bank_direct_interest`).
- **Conversão do demo:** visitantes do demo que criaram conta (evento novo `demo_converted`).

Os números que disparam a conversa sobre cobrança ficam como pergunta em aberto (seção 8).

*Na fatia 4:* o painel de admin mostra os três sinais, com a meta de cada um. A contagem é de **pessoas** (contas pessoais), fora os e-mails de `ADMIN_EMAILS`. Quem fecha o mês só na conta do casal conta para os dois membros.

## 4. Fora do escopo

- **E-mail transacional** (esqueci a senha, confirmação de e-mail, aviso de exclusão). Depende do endereço próprio que o autor vai criar; volta num PRD seguinte. Até lá, a política aponta um endereço provisório (`{{EMAIL_CONTATO}}`).
- Cobrança, planos e período de teste.
- Conexão direta pela Pluggy do Domínio (só o aviso de "em breve" e o registro de interesse entram aqui).
- Mover o token para cookie `httpOnly`. O front (Vercel) e a API (Render) estão em domínios diferentes, então isso depende de domínio próprio com subdomínio para a API. Fica registrado como próximo passo da sessão.
- Seção "como foi construído" na página pública.
- Domínio próprio e registro de marca. São pré-requisitos de divulgação (seção 8), não trabalho de código.

## 5. Proposta

### 5.1 LGPD: inventário dos dados

Base da política de privacidade. Toda mudança futura no `schema.prisma` que guarde dado pessoal novo atualiza esta tabela e a política.

| Dado | Onde | Para quê | Base legal | Some quando |
| :--- | :--- | :--- | :--- | :--- |
| Nome, e-mail, hash da senha | `User` | Conta e login | Execução de contrato | Exclusão da conta |
| Lançamentos, cartões, faturas, categorias, planos, desejos, reservas, objetivos, regras | Tabelas ligadas ao `User` | O produto em si | Execução de contrato | Exclusão da conta |
| Credenciais Pluggy (criptografadas), itens, contas, investimentos e pendências do banco | `Pluggy*` | Sincronizar o banco, se a pessoa quiser | Consentimento (a pessoa conecta) | Desconectar ou excluir a conta |
| Titular de cada conta do banco: nome, CPF/CNPJ e número da conta | `PluggyAccountMapping` (`ownerName`, `taxNumber`, `transferNumber`) | Reconhecer transferência entre contas suas ou do casal | Consentimento (a pessoa conecta) | Desconectar ou excluir a conta |
| Dados do casal (lançamentos compartilhados, acertos) | Conta `COUPLE`, `Family`, `CoupleSettlement` | Planejar a dois | Execução de contrato | Saída do último membro (ver 5.4) |
| Inscrições de push (endpoint, user agent) | `PushSubscription` | Avisos da semana e do plano | Consentimento (permissão do navegador) | Desativar o push, inscrição expirada ou exclusão da conta |
| Histórico de avisos enviados | `NotificationLog` | Não repetir aviso | Legítimo interesse | 90 dias (novo) |
| Eventos de uso, sem valores | `ProductEvent` | Melhorar o produto | Legítimo interesse | 12 meses (novo) ou exclusão da conta |
| Aceite dos termos | `User.termsVersion`, `termsAcceptedAt` (novos) | Provar o aceite | Cumprimento de obrigação legal | Exclusão da conta |

**Operadores (suboperadores) a listar na política:** Vercel (front e Vercel Web Analytics, agregado e sem cookies, que já está no `app/layout.tsx`), Render (API), provedor do Postgres, Pluggy (só para quem conecta o banco) e serviço de Web Push do navegador. Vercel e Render processam dados fora do Brasil, e a política precisa dizer isso (transferência internacional, art. 33).

### 5.2 Termos de uso e política de privacidade

- Duas páginas públicas e estáticas: `/termos` e `/privacidade`. O texto sai do inventário da seção 5.1, em linguagem simples, com data e número de versão.
- Os termos dizem que o produto é **gratuito durante o beta** e que, se a cobrança vier, ela será avisada com antecedência e quem já usa poderá exportar os dados e sair.
- O contato do encarregado de dados usa `{{EMAIL_CONTATO}}` até o e-mail próprio existir.
- A versão atual dos termos fica numa constante compartilhada (`TERMS_VERSION`), na API e no front.

### 5.3 Aceite

- Cadastro: uma caixa obrigatória, "Li e aceito os Termos de uso e a Política de privacidade", com os dois links. A API recusa cadastro sem aceite.
- `User` ganha `termsVersion String?` e `termsAcceptedAt DateTime?`. A migration é aditiva (ADR-024), e contas antigas ficam com nulo.
- Ao entrar, se `termsVersion` for diferente da versão atual, uma tela pede o aceite antes de seguir (`POST /users/me/terms`). Isso vale para as contas antigas e para toda mudança de versão.

### 5.4 Excluir a conta

- **Tela:** Configurações → "Excluir minha conta". A tela explica o que some e o que acontece com o casal, pede a senha e só então exclui. Depois disso, sai do app e volta para a página pública.
- **API:** `DELETE /users/me` passa a exigir a senha no corpo.
- **Ordem da exclusão, dentro de uma transação:**
  1. Se houver conexão Pluggy, tentar apagar o webhook e os itens na aplicação Pluggy da pessoa. Isso é feito por tentativa: uma falha não impede a exclusão, só fica registrada no log, sem dado pessoal.
  2. Sair da família (mesma regra da seção 5.5).
  3. Apagar o usuário. Se o `Restrict` de `Transaction.category` atrapalhar o cascade, apagar primeiro os lançamentos e depois o usuário. O teste decide qual caminho fica.
- **Teste de integração** cobrindo pessoa sozinha, pessoa em casal e último membro do casal. Depois de cada caso, nenhuma tabela pode ter linha ligada ao usuário.

### 5.5 Sair do casal

- `POST /family/leave` e um botão em Configurações → Casal.
- Quem sai deixa de ver os dados do outro e deixa de ser visto, na hora.
- **Conta do casal:**
  - se ainda resta um membro, ela fica com ele, e quem saiu perde o acesso;
  - se não resta ninguém, a conta `COUPLE`, a `Family`, os convites e os acertos são apagados.
- O aceite do convite (`/join/[token]`) passa a dizer: "A outra pessoa vai ver suas transações, cartões e reservas pessoais, só para leitura. Você pode sair do casal quando quiser em Configurações."
- Abrir o link não aceita mais nada: a tela mostra o aviso e só aceita no toque em "Aceitar convite".

### 5.6 Exportar os dados

- `GET /users/me/export` devolve um JSON com tudo o que é da pessoa: perfil, cartões, faturas, categorias, lançamentos, planos, desejos, reservas, objetivos, regras e o aceite dos termos.
- As credenciais Pluggy **nunca** entram, nem criptografadas. Os itens conectados entram só com nome da instituição e data.
- A conta do casal não entra, porque é compartilhada. A tela explica isso, e quem estiver na conta do casal pode exportá-la separadamente pelo mesmo botão. Na prática, o botão exporta a **conta ativa**: a pessoal ou, com ela selecionada, a do casal (sem o e-mail interno). O parceiro em modo leitura nunca é exportado.
- Um teste de integração lista todo model do schema com `userId` e exige que cada um tenha lugar no arquivo. Um model novo quebra o teste até alguém decidir se ele entra na exportação e na política.
- Tela: Configurações → "Baixar meus dados", que baixa um arquivo `dominio-dados-AAAA-MM-DD.json`.
- Limite de chamadas (ADR-011): no máximo 3 exportações por hora por pessoa.

### 5.7 Sessão revogável

- `User` ganha `tokenVersion Int @default(0)`, que vai dentro do JWT. O `AuthMiddleware` recusa token com versão diferente da atual.
- A versão sobe ao trocar a senha e ao excluir a conta. Um botão "Sair de todos os aparelhos" em Configurações também sobe a versão.
- *Na fatia 3:* o app não tem troca de senha. Quando ela existir, precisa chamar `revokeSessions`. A exclusão não precisa subir a versão: o middleware recusa token de conta que não existe mais. Token emitido antes da fatia 3 (sem `tv`) vale como versão 0, então ninguém cai no deploy.
- Custo: uma leitura do `User` por requisição. O middleware já precisa do usuário para o `X-Account-Id`; se não precisar, cache curto em memória.

### 5.8 Retenção

- O job de hora em hora (ADR-026) ganha uma faxina diária: apaga `ProductEvent` com mais de 12 meses e `NotificationLog` com mais de 90 dias.
- *Na fatia 4:* a faxina roda em toda rodada do job (de hora em hora, antes dos avisos), e não uma vez por dia. O delete é por data e idempotente, então isso só mantém o prazo em dia. Ela depende de `NOTIFICATIONS_JOB_ENABLED=true`, que já é o caso em produção. Os prazos ficam em `src/utils/retention.ts` e precisam bater com o texto da política.

### 5.9 Modo demo

**Princípio:** cada visitante tem a própria conta fictícia. Ninguém vê o que outro visitante mexeu, e não existe conta de demo para vandalizar.

- **Entrada:** botão "Ver demo" na página pública e no login. Ele chama `POST /auth/demo`, que cria a conta e devolve um token, e o visitante cai direto na home.
- **Conta:** um `User` com `isDemo Boolean @default(false)` (novo campo, aditivo), e-mail `demo-<id>@demo.dominio.app` e senha aleatória que ninguém conhece.
- **Dados fictícios, montados em relação à data de hoje**, para a semana e o mês estarem sempre "vivos":
  - persona: um casal fictício (por exemplo, "Ana e Bruno"); o visitante entra como Ana;
  - três meses de lançamentos, com renda, contas fixas, mercado, lazer e um mês fechado com sobra;
  - plano do mês atual confirmado, com uma categoria perto do limite (para mostrar o alerta) e a semana com valor ainda disponível;
  - itens na caixa "A classificar", para o visitante experimentar a classificação;
  - dois cartões com fatura aberta, uma assinatura e uma compra parcelada;
  - reservas com saldo e um objetivo ("Viagem") recebendo dinheiro;
  - Bruno como segundo membro, mais a conta do casal com contas divididas (ADR-019), para a divisão do casal aparecer.
- **O que fica desligado no demo:**
  - Pluggy: a tela do banco mostra "No demo, a conexão com o banco fica desligada";
  - push;
  - convites para o casal;
  - troca de e-mail e senha.
  A API bloqueia essas rotas para `isDemo`, não só o front.
- **Faixa no topo de todas as telas:** "Você está no demo. Nada aqui é real e tudo some em 24 h. **Criar minha conta**". Criar conta a partir do demo leva ao cadastro normal; os dados do demo não são migrados.
- **Vida útil:** o token do demo vale 24 h. A faxina diária (5.8) apaga contas `isDemo` com mais de 24 h, junto com a família e a conta do casal fictícias.
- **Métricas:** os eventos de contas demo levam `demo: true`. O admin separa o demo das contas reais e mostra a conversão (`demo_converted`).
- **Proteção:** limite de chamadas no `POST /auth/demo` (por exemplo, 5 por hora por IP) e um teto global de contas demo vivas (por exemplo, 500), com mensagem amigável quando o teto é atingido.
- **Desempenho:** montar a conta inteira numa única transação, com `createMany`, em menos de 1 s. O seed fica numa função pura e testável que gera os dados a partir de uma data (`buildDemoData(today)`), no mesmo espírito do ADR-022.

*Como ficou na fatia 5:*
- **Montagem em duas partes.** `buildDemoData` (em `src/utils/demo-data.ts`) descreve tudo sem ids e de forma determinística. O `DemoRepository` grava a base numa transação com inserts em lote. O plano do mês passa pelo próprio `PlanService` (confirmar e fechar), para a foto do plano e o fechamento seguirem as regras do app de verdade. Leva cerca de 2 s numa máquina carregada; vale medir em produção.
- **Faturas e parcelas como o app grava.** A fatura de cada compra no crédito segue a mesma regra do `InvoiceService`. A compra parcelada é uma linha por parcela, ligada à primeira, e a recorrência é a primeira mais 12 ocorrências, como o front cria. Os testes rodam a montagem em datas de borda (virada de ano, fevereiro, dia 31, dia do fechamento).
- **Métricas limpas:** em vez de marcar eventos com `demo: true`, conta demo **não grava evento nenhum** (o INSERT só acontece para conta real), e as consultas do admin sobre contas, lançamentos e planos ignoram `isDemo`. O evento `demo_started` não foi criado, porque sumiria com a faxina de 24 h. A conversão (`demo_converted`) é gravada pela conta nova, depois do cadastro.
- **Sem aceite dos termos no demo:** a conta é fictícia e não guarda dado de ninguém.
- **Bloqueios na API:** `PUT`/`DELETE /users/me`, push, importação de extrato, convite, conta do casal, sair do casal e todas as escritas em `/pluggy`. As leituras continuam abertas (a tela do banco mostra o aviso do demo).
- **Faxina:** a mesma rodada da retenção apaga as contas demo com mais de 24 h, as três de uma vez, e a família fictícia.

### 5.10 Banco: "em breve" e o fluxo de hoje

Na tela Banco (`/bank-sync`), para quem ainda não conectou:

> **Conexão direta com o seu banco: em breve**
> Estamos preparando a conexão pelo próprio Domínio: você escolhe o banco, entra com a sua senha no ambiente do banco e pronto. [Me avise quando chegar]
>
> **Já tem conta na Pluggy ou quer criar uma?**
> Dá para conectar hoje, com a sua própria credencial da Pluggy. [Como funciona] [Conectar com minha credencial]

- "Me avise quando chegar" registra `bank_direct_interest`, que serve de sinal de demanda (3.1). Fica marcado para a pessoa, e o botão vira "Vamos te avisar".
  - *Na fatia 6:* em vez do evento, o pedido fica no campo `User.bankDirectInterestAt` (rota `POST /users/me/bank-direct-interest`, que guarda só a primeira data). Os eventos somem em 12 meses e o sinal precisa ser durável. O painel conta por esse campo, e a exportação dos dados inclui a data. No demo, a rota é bloqueada.
  - "Como funciona" e "Conectar com minha credencial" viraram um botão só: ele abre o passo a passo e o formulário juntos.
- "Como funciona" abre um passo a passo curto: criar a conta na Pluggy, onde achar o Client ID e o Client Secret, e o que o Domínio faz com eles (criptografa e nunca mostra de volta).
- O fluxo da credencial própria (ADR-025) continua igual.
- A página pública repete a mensagem de forma resumida (5.11).

### 5.11 Página pública

**Rota:** a página pública vira `/`, e a home do app vai para `/inicio`. O `start_url` do PWA (`app/manifest.ts`) passa para `/inicio`, então quem instalou o app nem vê a página pública. Quem já está logado e abre `/` no navegador vê a página com "Abrir o app" no lugar de "Criar conta".

A página é estática, renderizada no servidor, para carregar rápido e ser encontrada em buscas.

**Conteúdo, de cima para baixo:**

1. **Topo:** a tese do produto, planejar e não só registrar. Exemplo: "Planeje o mês, viva a semana e saiba para onde foi o dinheiro." Botões **Ver demo** (principal) e **Criar conta grátis**, com o selo "Gratuito durante o beta".
2. **Como funciona**, em três passos com imagens reais do app:
   - planejar o mês;
   - acompanhar quanto ainda dá para gastar na semana;
   - fechar o mês e decidir a sobra.
3. **Para o casal:** conta compartilhada, divisão das contas fixas (junto, proporcional ou meio a meio) e cada um com a sua conta pessoal.
4. **Banco:** "Conexão direta com o banco em breve. Já tem conta na Pluggy? Conecte hoje com a sua credencial." Também vale para quem prefere sem banco: lançamento rápido e importação de extrato.
5. **Seus dados:** três frases (criptografia das credenciais, exclusão e exportação quando quiser, sem venda de dados) e o link para a política.
6. **Rodapé:** Termos, Privacidade, contato (`{{EMAIL_CONTATO}}`) e o aviso "Domínio é um projeto independente em beta".

**Prévia no LinkedIn:** metadados Open Graph e Twitter (título, descrição e imagem 1200×630 com a marca, ADR-030), gerados pela API de metadados do Next 16. A página não diz "como foi construído" (decisão do autor), mas pode ter um link discreto "Feito por Guilherme Ramos Nepomuceno" para o LinkedIn.

*Como ficou na fatia 7:*
- **Texto do topo:** pelo ADR-030 (uma frase da marca por tela), o título é a assinatura "Seu mês no azul.", e o subtítulo, a descrição do produto.
- **Imagens:** os prints de "Como funciona" e da imagem de prévia são reais, tirados do modo demo (dados fictícios da Ana), sem a faixa do demo e sem o guiado. Ficam em `public/landing/`. Se as telas mudarem muito, vale tirar de novo.
- **Sem JavaScript:** a página sai pronta do servidor (o `AuthGuard` não segura rota aberta), então o link compartilhado mostra conteúdo mesmo antes de carregar o JavaScript. Quem já entrou vê "Abrir o app" no lugar de "Criar conta".
- **Endereço da prévia:** o `metadataBase` vem de `NEXT_PUBLIC_SITE_URL` (padrão `https://dominio-fawn.vercel.app`). Com o domínio próprio, basta trocar a variável.
- **Home do app em `/inicio`:** a chave de tela `home` foi mantida, para o histórico do admin seguir contínuo. Os links internos, o PWA (`start_url`) e o clique nas notificações agora apontam para `/inicio`.
- **Rodapé:** "Feito por Guilherme Ramos Nepomuceno" ficou em texto, sem link. Falta o endereço do LinkedIn.

## 6. Resumo da experiência por perfil

| Quem | O que vê |
| :--- | :--- |
| Visitante do LinkedIn | Página pública com prévia no post → "Ver demo" → app com dados fictícios e a faixa do demo → "Criar minha conta". |
| Pessoa nova | Cadastro com aceite → app sem banco, com lançamento rápido e importação de extrato → na tela do banco, "em breve" e a opção da credencial própria. |
| Quem já usa | Na próxima entrada, aceite dos termos → tudo igual, com as opções novas em Configurações. |
| Casal | Aviso claro no convite → cada um pode sair quando quiser → a conta do casal some quando os dois saem. |
| Autor (admin) | Métricas separando demo de contas reais, com os sinais de demanda. |

## 7. Requisitos

### Produto e front

- [ ] `/termos` e `/privacidade`, estáticas, com versão e data.
- [ ] Caixa de aceite no cadastro e tela de aceite quando a versão muda.
- [ ] Configurações: "Baixar meus dados", "Sair de todos os aparelhos", "Sair do casal" e "Excluir minha conta" (com senha).
- [ ] Texto novo no aceite do convite (`/join/[token]`).
- [ ] Tela Banco: blocos "em breve" e "credencial própria", "Me avise quando chegar" e o passo a passo.
- [ ] Modo demo: "Ver demo" na página pública e no login, faixa do demo e telas bloqueadas com mensagem.
- [ ] Página pública em `/`, home do app em `/inicio` e `start_url` do PWA atualizado.
- [ ] Open Graph e imagem de prévia.
- [ ] Eventos novos: `bank_direct_interest`, `demo_started`, `demo_converted`, `terms_accepted`.

### API

- [ ] Migration aditiva: `User.termsVersion`, `termsAcceptedAt`, `tokenVersion` e `isDemo`.
- [ ] Cadastro exige aceite; `POST /users/me/terms`.
- [ ] `DELETE /users/me` com senha, saída da família, limpeza na Pluggy por tentativa e teste de integração dos três casos.
- [ ] `POST /family/leave`, apagando a conta do casal quando não sobra membro.
- [ ] `GET /users/me/export`, sem credenciais, com limite de chamadas.
- [ ] `tokenVersion` no JWT e no `AuthMiddleware`, e `POST /auth/logout-all`.
- [ ] `POST /auth/demo` com `buildDemoData(today)` testado, limite por IP e teto global.
- [ ] Rotas de Pluggy, push, convite e troca de credencial bloqueadas para `isDemo`.
- [ ] Faxina diária: eventos com mais de 12 meses, avisos com mais de 90 dias e contas demo com mais de 24 h.
- [ ] Admin separa demo de contas reais e mostra os sinais da seção 3.1.

## 8. Riscos e pontos que precisam de validação

- ~~**Cascade da exclusão.**~~ Resolvido na fatia 1: o teste de integração (`npm run test:int` na API, também no CI) prova que o cascade apaga tudo.
- **Texto jurídico.** A política e os termos são escritos a partir do inventário, mas não substituem a revisão de um advogado. Para um beta gratuito, o risco é aceitável. Antes de cobrar, revisar.
- **Nome e marca.** "Domínio" é uma marca forte no software brasileiro (Domínio Sistemas, contábil). Pesquisar no INPI **antes** de divulgar, porque trocar o nome depois dos posts custa caro.
- **Domínio próprio.** `dominio-fawn.vercel.app` passa pouca confiança num produto que pede dados financeiros, e o domínio próprio também abre caminho para o cookie `httpOnly` (seção 4).
- **Monitor da API.** O ADR-026 depende de um monitor externo. Se ele parar, o primeiro clique vindo do LinkedIn espera cerca de 50 s.
- **Custo do demo.** Cada visitante cria algumas centenas de linhas. Com a faxina de 24 h e o teto global, o volume fica limitado, mas vale acompanhar o tamanho do banco no plano do provedor.
- **Mudar a home de rota.** Mover `/` para `/inicio` mexe na navegação (ADR-014), nos links de push e nos testes E2E. Revisar todos os `href="/"` e `router.push("/")`.

### Perguntas em aberto (decididas em 2026-11-29)

1. **Números do sinal de demanda (3.1).** O PRD de cobrança abre com 30 contas reais que fecharam o 2º mês, ou com 50 pedidos de "Me avise" da conexão direta, o que vier primeiro.
2. **Persona do demo.** "Ana e Bruno": casal com renda somada de classe média, um objetivo de viagem e um financiamento.
3. **Página pública em `/`.** O link que circula é o da raiz, e o PWA instalado nem passa por ela. A home do app vai para `/inicio`.

## 9. Entrega em fatias

Cada fatia segue o ADR-012: primeiro a API, depois o front, e nada vai para produção antes de compilar e testar localmente por completo.

1. **Exclusão que funciona.** Teste de integração do cascade, correção se precisar, senha no `DELETE /users/me`, saída da família, limpeza na Pluggy e a tela "Excluir minha conta". *Pronta localmente em 2026-11-29: unidade, integração e E2E passando; falta publicar (ADR-012).*
2. **Casal e exportação.** `POST /family/leave`, o texto do convite, `GET /users/me/export` e as telas correspondentes. *Pronta localmente em 2026-11-29; falta publicar.*
3. **Aceite e sessão.** Migration, `/termos` e `/privacidade`, aceite no cadastro e na versão nova, `tokenVersion` e "Sair de todos os aparelhos". *Pronta localmente em 2026-11-29; falta publicar. A política já promete a retenção de 12 meses e 90 dias, então **as fatias 3 e 4 vão para produção juntas**. O contato do encarregado fica em `CONTACT_EMAIL` (`lib/legal.ts`), nulo até o e-mail existir.*
4. **Retenção e métricas.** Faxina diária e o admin com os sinais de demanda. *Pronta localmente em 2026-11-29; vai para produção junto com a fatia 3.*
5. **Modo demo.** `buildDemoData`, `POST /auth/demo`, bloqueios, faixa e faxina das contas demo. *Pronta localmente em 2026-11-29; falta publicar. Hoje o botão "Ver demo" fica no login; na fatia 7 ele vai também para a página pública.*
6. **Banco.** Blocos "em breve" e "credencial própria", "Me avise quando chegar" e o passo a passo. *Pronta localmente em 2026-11-29; falta publicar.*
7. **Página pública.** `/` pública, `/inicio`, `start_url`, Open Graph e imagem de prévia. *Pronta localmente em 2026-11-29; falta publicar.*

**Pré-requisitos de divulgação** (fora do código): pesquisa no INPI, domínio próprio, e-mail de contato no lugar de `{{EMAIL_CONTATO}}` e monitor da API ativo.
