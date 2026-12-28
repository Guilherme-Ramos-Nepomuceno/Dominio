# ADR-040: Conexão de outras IAs por MCP, com OAuth e token pessoal

- **Data**: 2026-11-30
- **Revisado**: 2026-12-06
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: MCP, OAuth, IA, segurança
- **Repositórios**: destinne-api + destinne
- **Origem**: separado do [ADR-036](036-assistente-com-ia-e-conexao-por-mcp.md) em 2026-12-06

## Contexto e problema

Quem paga Claude Pro ou ChatGPT Plus em geral não tem chave de API, então não usa o chat do app ([ADR-036](036-assistente-com-ia-e-conexao-por-mcp.md)). Essas IAs, e ferramentas como Claude Code e Cursor, conversam com serviços externos por MCP. O acesso precisa valer para uma conta só, poder ser revogado e nunca guardar segredo legível.

## Opções consideradas

- **Só o chat do app**: deixa de fora quem só tem assinatura.
- **Token pessoal para todos os clientes**: Claude e ChatGPT na web não aceitam cabeçalho próprio e exigem OAuth.
- **OAuth 2.1 para os clientes web e token pessoal para os que aceitam cabeçalho** (escolhida).

## Decisão

Servidor em `destinne-api/src/mcp/`, com as mesmas tools do [ADR-036](036-assistente-com-ia-e-conexao-por-mcp.md):

- Servidor MCP remoto em `POST /mcp` (Streamable HTTP, sem sessão), com as mesmas tools. A escrita aplica direto, porque o cliente (Claude, ChatGPT...) já pede confirmação pela anotação `readOnlyHint: false`. Só aparece com o escopo `dominio:write`.
- OAuth 2.1 do SDK do MCP (registro dinâmico, PKCE, rotação do refresh, revogação, metadados). O `McpAccessService` é o provider: o `/authorize` manda para a tela `/conectar-ia` do app, onde a pessoa escolhe a conta (a ativa) e se permite escrita.
- Na `/conectar-ia`, a decisão é pelo **endereço que recebe o código** (`redirect_uri`), mostrado em destaque. O nome do cliente vem do registro dinâmico e qualquer um pode registrar um "Claude". Endereço fora da lista de clientes conhecidos e que não seja do próprio computador aparece como desconhecido, com aviso (`lib/mcp-consent.ts`). A escrita começa desligada.
- Token pessoal (vence em 180 dias) para clientes que aceitam cabeçalho: Claude Code, Cursor, VS Code.
- Todo acesso vale para **uma** conta e cai com "Sair de todos os aparelhos", ao sair do casal ou ao apagar a conta. No banco, só o hash SHA-256 dos tokens.
- Ligado só com `API_PUBLIC_URL` e `APP_PUBLIC_URL`.

## Confirmação

`mcp-access.int.spec.ts` (destinne-api) e `lib/__tests__/mcp-consent.test.ts`.

## Consequências

### Positivas

- Quem só tem assinatura usa o Destinne pela IA que já paga, com o mesmo cálculo das telas.
- Um acesso vazado vale para uma conta só e cai com "Sair de todos os aparelhos".

### Negativas

- A escrita pelo MCP não passa pela proposta do app: depende de o cliente pedir confirmação.
- Duas formas de acesso (OAuth e token pessoal) para manter e revogar.

## Links

- [ADR-036](036-assistente-com-ia-e-conexao-por-mcp.md), [ADR-039 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/039-dados-de-quem-usa.md)
