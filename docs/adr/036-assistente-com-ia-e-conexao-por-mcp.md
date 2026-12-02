# ADR-036: Assistente com IA (chave da própria pessoa) e conexão por MCP

- **Data**: 2026-11-30
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: assistente, IA, MCP, OAuth, segurança, LGPD
- **Repositórios**: Dominio + dominio-api

## Contexto e problema

A ideia é a pessoa conversar sobre as finanças dela com a IA que ela já paga e pedir coisas do app ("registra 45 na feira", "classifica o que está sem categoria"). Três dúvidas:

1. **Como a IA chega nos dados?** RAG (busca por semelhança em embeddings), tools (funções que a IA chama) ou MCP.
2. **Quem paga o modelo?** A chave de API é cobrada à parte da assinatura. Quem paga Claude Pro ou ChatGPT Plus em geral não tem chave.
3. **Como a IA muda dados sem risco?** Descrições de lançamentos vêm do banco e são texto de fora, o que abre espaço para prompt injection.

## Opções consideradas

- **RAG sobre os lançamentos**: serve para achar trecho parecido em muito texto. As perguntas aqui são soma, filtro e comparação ("quanto gastei com mercado em outubro?"), e somar o que a busca trouxe dá número errado.
- **Tools sobre os services que já existem**: a IA escolhe a função, a API calcula com as mesmas regras das telas (conta ativa, mês financeiro) e devolve JSON enxuto.
- **Só MCP**: atende quem tem assinatura, mas não deixa o assistente dentro do app.
- **AI SDK da Vercel (um SDK para todos os provedores)** ou **SDKs oficiais com um adaptador próprio**.

## Decisão

**Um registro único de tools, servido de dois jeitos: o chat do app (chave da pessoa) e um servidor MCP remoto (para quem usa Claude, ChatGPT, Claude Code, Cursor...).** Sem RAG.

### Tools (`dominio-api/src/assistant/`)

- Cada tool tem nome, rótulo para a tela, descrição, schema zod e o handler, que chama o service da tela. O mesmo zod valida a entrada e gera o JSON Schema que vai para o provedor.
- Leitura: `resumo_do_mes`, `gastos_por_categoria`, `buscar_lancamentos` (soma tudo o que bateu no filtro e lista até o limite), `plano_do_mes`, `semana_atual`, `faturas_dos_cartoes`, `listar_categorias`, `listar_cartoes`, `objetivos_e_reservas`, `a_classificar`.
- Escrita, em dois passos: `prepare` confere na conta ativa e escreve o resumo; `apply` grava. Tools: `criar_lancamento`, `classificar_lancamentos`, `criar_regra_de_categoria`, `criar_objetivo`.
- Resultado acima de 24 mil caracteres é cortado com aviso, para não gastar a chave da pessoa à toa.

### Chat do app

- **Provedores**: Claude pelo SDK oficial da Anthropic; OpenAI, OpenRouter e Gemini pela API de chat da OpenAI (SDK `openai`, só muda o `baseURL`). Cada provedor tem um loop próprio (`runners/`) atrás da mesma interface.
- **Chave**: fica por pessoa (quem fez login), criptografada com AES-256-GCM e com chave própria (`AI_KEYS_ENCRYPTION_KEY`, separada da Pluggy), e nunca volta para o app. Só os 4 últimos caracteres. Sem a variável, o assistente fica desligado. Salvar a chave lista os modelos do provedor, o que já confere a chave sem gastar tokens. Fora do Claude não fixamos nomes de modelo: a lista vem do provedor.
- **Histórico só cresce (append-only)**: o Claude recusa histórico editado quando ele tem blocos de raciocínio. A conversa guarda o histórico no formato do provedor e prende provedor, modelo e system prompt. O que muda a cada mensagem (data de hoje, mês financeiro, ações confirmadas desde a última mensagem) vai no começo da própria mensagem. Trocar de modelo vale para conversas novas.
- **Claude**: raciocínio adaptativo com `drop_block` (beta `thinking-binding-controls-2026-08-01`), `effort: medium`, cache de prompt automático e fallback do servidor em caso de recusa (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`; o Haiku não tem). Entrada de tool chega em streaming (`eager_input_streaming`) e é validada antes de rodar. Turno cortado por `max_tokens` ou recusa nunca executa tool.
- **Limites**: 8 rodadas de tools por resposta, 4 mil caracteres por mensagem, histórico de até 400 mil caracteres (depois pede conversa nova), 30 mensagens a cada 10 minutos por pessoa e uma resposta por vez em cada conversa (trava em memória e trava otimista no banco).
- **Escrita por proposta**: no app, a tool de escrita só cria uma `AssistantAction` PENDING. A pessoa confirma num botão, e só então `apply` roda. Dois cliques aplicam uma vez só, e a proposta vence em 24 horas. Texto do banco não consegue mudar nada sozinho.
- **Resposta em stream (SSE)**: `POST /assistant/chat` confere tudo antes de abrir o stream. Erro conhecido vira HTTP com status; depois de aberto, vira evento `error`. Fechar a tela interrompe o provedor.

### MCP (`dominio-api/src/mcp/`)

- Servidor MCP remoto em `POST /mcp` (Streamable HTTP, sem sessão), com as mesmas tools. A escrita aplica direto, porque o cliente (Claude, ChatGPT...) já pede confirmação pela anotação `readOnlyHint: false`. Só aparece com o escopo `dominio:write`.
- OAuth 2.1 do SDK do MCP (registro dinâmico, PKCE, rotação do refresh, revogação, metadados). O `McpAccessService` é o provider: o `/authorize` manda para a tela `/conectar-ia` do app, onde a pessoa escolhe a conta (a ativa) e se permite escrita.
- Token pessoal (vence em 180 dias) para clientes que aceitam cabeçalho: Claude Code, Cursor, VS Code.
- Todo acesso vale para **uma** conta e cai com "Sair de todos os aparelhos", ao sair do casal ou ao apagar a conta. No banco, só o hash SHA-256 dos tokens.
- Ligado só com `API_PUBLIC_URL` e `APP_PUBLIC_URL`.

### LGPD

- Aceite explícito antes de ligar o chat: os dados da conta ativa vão para o provedor escolhido. Na conta do casal, isso inclui os dados dos dois. A tela de aprovação do MCP diz o mesmo.
- A exportação dos dados traz a conexão (sem a chave), as conversas (a transcrição e as ações) e os apps conectados (sem os hashes). Apagar a conta apaga tudo em cascata.
- O modo demo não liga o assistente nem cria acessos MCP.

## Consequências

- Pergunta sobre dinheiro é respondida com o mesmo cálculo das telas, e uma regra nova vale nos dois lugares.
- Quem só tem assinatura usa o Domínio pelo MCP, sem chave. Quem tem chave usa dentro do app.
- Os parâmetros do Claude (betas de `drop_block` e fallback) só são conferidos de verdade com uma chave válida. Antes de produção, falta um teste com chave real.
- Duas tabelas de conversa/ação e três de MCP, todas novas (ADR-024: só adiciona).
- Tool nova muda o conjunto de tools: nas conversas antigas do Claude, o `drop_block` descarta o raciocínio anterior em vez de dar erro.
