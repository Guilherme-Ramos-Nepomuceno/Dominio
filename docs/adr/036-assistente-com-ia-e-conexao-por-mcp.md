# ADR-036: Assistente com IA (chave da própria pessoa) e tools compartilhadas com o MCP

- **Data**: 2026-11-30
- **Revisado**: 2026-12-28
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: assistente, IA, MCP, OAuth, segurança, LGPD
- **Repositórios**: destinne + destinne-api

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

### Tools (`destinne-api/src/assistant/`)

- Cada tool tem nome, rótulo para a tela, descrição, schema zod e o handler, que chama o service da tela. O mesmo zod valida a entrada e gera o JSON Schema que vai para o provedor.
- Leitura (resumo do mês, gastos, busca, listas, e uma tool para cada pergunta de tela: plano, semana, faturas, contas pendentes, recorrentes e parcelas, fechamento, regras, detalhe de uma categoria) e escrita (lançar, classificar, criar regra e objetivo), em `src/assistant/tools/`.
- Uma tool soma (`somar_lancamentos`: total, com filtro e divisão por categoria, cartão, dia, semana, mês ou descrição) e outra lista (`buscar_lancamentos`). O modelo nunca soma lista. Uma linguagem de consulta aberta (GraphQL, SQL) foi descartada: dá ao modelo mais jeitos de errar o filtro, e a regra do que conta como gasto sairia dos services.
- O período é escolhido pelo nome (`esta_semana`, `mes_passado`), por datas exatas ou por mês, e o servidor calcula as datas, com o início de semana e de mês da pessoa. O resultado sempre diz de quando a quando foi. Parâmetro desconhecido ou período ambíguo volta como erro, para o modelo corrigir, em vez de cair no mês atual.
- A soma vem da mesma fonte e das mesmas regras do resumo do mês: transferência e pagamento de fatura ficam fora, estorno desconta, e o pendente vem separado do pago.
- Categoria e cartão vão pelo nome; o servidor acha o item na conta ativa. Nome que não existe ou serve para mais de um volta como erro com as opções, em vez de o modelo adivinhar.
- Escrita em dois passos: `prepare` confere na conta ativa e escreve o resumo; `apply` grava. Na classificação, o resumo mostra os lançamentos, de qual categoria estão saindo e deixa de fora o que já está certo; cancelado, lançamento do parceiro e tipos misturados são recusados. Na regra, mostra o que ela teria pegado nos últimos 3 meses, recusa nome genérico ("pix recebido") e, se já existe regra para o nome, propõe trocar a categoria dela.
- `conferir_categorias` só aponta suspeitas: lançamento que contraria uma regra ou o costume (ao menos 3 vezes e 75% dos lançamentos da mesma loja nos últimos 6 meses). Quem decide é a pessoa.
- Resultado acima de 24 mil caracteres é cortado com aviso, para não gastar a chave da pessoa à toa.

### Chat do app

- **Provedores**: Claude pelo SDK oficial da Anthropic; OpenAI, OpenRouter e Gemini pela API de chat da OpenAI (SDK `openai`, só muda o `baseURL`). Cada provedor tem um loop próprio (`runners/`) atrás da mesma interface.
- **Chave**: fica por pessoa (quem fez login), criptografada com AES-256-GCM e com chave própria (`AI_KEYS_ENCRYPTION_KEY`, separada da Pluggy), e nunca volta para o app. Só os 4 últimos caracteres. Sem a variável, o assistente fica desligado. Salvar a chave lista os modelos do provedor, o que já confere a chave sem gastar tokens. Fora do Claude não fixamos nomes de modelo: a lista vem do provedor.
- **Histórico gravado só cresce**: provedor, modelo e system prompt ficam presos à conversa, porque o Claude recusa histórico editado com raciocínio. O que muda a cada mensagem (data, mês financeiro, ações confirmadas) vai no começo da própria mensagem. Trocar de modelo vale para conversas novas.
- **Histórico enviado ao Gemini é enxuto**: os dados das consultas pesam cerca de 90% do histórico e iam de novo em cada pedido. Acima de 60 mil caracteres, as perguntas antigas vão só com a pergunta e a resposta, e as 2 últimas vão inteiras; o modelo é avisado e consulta de novo se precisar. Sem resumo por IA, que custaria outra chamada e poderia trocar valores. O Claude recebe o histórico inteiro, porque recusa histórico editado.
- **Claude**: raciocínio adaptativo, cache de prompt e fallback do servidor em caso de recusa (parâmetros em `src/assistant/runners/`). A entrada de tool é validada antes de rodar, e turno cortado por `max_tokens` ou recusa nunca executa tool.
- **Limites**: 8 rodadas de tools por resposta, 4 mil caracteres por mensagem, histórico enviado de até 400 mil caracteres e gravado de até 2 milhões (depois pede conversa nova), 30 mensagens a cada 10 minutos por pessoa e uma resposta por vez em cada conversa (trava em memória e trava otimista no banco).
- **Escrita por proposta**: no app, a tool de escrita só cria uma `AssistantAction` PENDING. A pessoa confirma num botão, e só então `apply` roda. Dois cliques aplicam uma vez só, e a proposta vence em 24 horas. Texto do banco não consegue mudar nada sozinho.
- **Resposta em stream (SSE)**: `POST /assistant/chat` confere tudo antes de abrir o stream. Erro conhecido vira HTTP com status; depois de aberto, vira evento `error`. A conexão cair não interrompe a resposta, porque o iPhone a derruba sempre que a tela apaga: o servidor termina, grava, e `GET /assistant/conversations/:id` diz em `pendingMessage` o que ainda está sendo respondido, para a tela buscar ao voltar. Só o botão "Parar" (`POST /assistant/conversations/:id/stop`) interrompe o provedor. O custo é a chave da pessoa pagar uma resposta que ela talvez não leia, limitada pelas 8 rodadas.
- **Reabrir na mesma conversa**: voltando em até 30 minutos, a tela abre na última conversa daquela conta; depois disso, em uma nova. Só o id e a hora ficam no navegador.

### MCP

As mesmas tools são servidas por um servidor MCP remoto, para quem usa Claude, ChatGPT ou outra IA com assinatura. As regras de acesso estão no [ADR-040](040-conexao-de-outras-ias-por-mcp.md).

### LGPD

- Aceite explícito antes de ligar o chat: os dados da conta ativa vão para o provedor escolhido. Na conta do casal, isso inclui os dados dos dois. A tela de aprovação do MCP diz o mesmo.
- A exportação dos dados traz a conexão (sem a chave), as conversas (a transcrição e as ações) e os apps conectados (sem os hashes). Apagar a conta apaga tudo em cascata.
- O modo demo não liga o assistente nem cria acessos MCP.

## Consequências

- Pergunta sobre dinheiro é respondida com o mesmo cálculo das telas, e uma regra nova vale nos dois lugares.
- Quem só tem assinatura usa o Destinne pelo MCP, sem chave. Quem tem chave usa dentro do app.
- Os parâmetros beta do Claude só são conferidos com uma chave válida. Antes de produção, falta um teste com chave real.
- Duas tabelas de conversa/ação e três de MCP, todas novas (ADR-024: só adiciona).

## Links

- [ADR-011 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/011-endurecimento-de-seguranca-da-api.md): segurança da API, na mesma linha da chave criptografada e do hash dos tokens.
- [ADR-040](040-conexao-de-outras-ias-por-mcp.md)
- [ADR-024 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/024-migrations-somente-aditivas.md)
