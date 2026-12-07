# Architecture Decision Records

A numeração é única entre o front (Dominio) e a API (dominio-api), em ordem cronológica. Cada ADR fica no repositório em que a decisão tem mais impacto.

Os ADRs dizem **como o projeto é hoje**: as decisões e as regras de negócio que quem for mexer no código deve seguir. Não são um histórico; o histórico fica no git.

## Regras

- **Vale o que está escrito.** Se o código e o ADR discordam, um dos dois está errado: corrija o código ou corrija o ADR, no mesmo PR.
- **Decisão nova que muda uma regra antiga corrige o ADR antigo no mesmo PR.** O ADR antigo passa a dizer a regra nova, ou aponta para o ADR que agora a define. Nada de "Resolvido em", "antes era" ou "complementado depois" no texto.
- **PRD não entra no repositório nem é citado em ADR.** O PRD serve para planejar a implementação e fica defasado logo; fica em `docs/prd/`, que o git ignora. O que foi decidido, e por quê, vai para o ADR.
- **Cada regra mora num ADR só.** Os outros apontam para ele em vez de repetir. Exemplo: a ordem de publicação está no ADR-012, e o ADR-024 só aponta.
- **Revisado** no cabeçalho traz a data da última correção de conteúdo.
- **Status**: `Proposto` (ainda não vale), `Aceito` (vale) ou `Substituído por ADR-NNN`, quando a decisão inteira foi trocada. Nesse caso o texto fica curto: o que era, e por que saiu.

## Como escrever

- Comece pelo [MODELO.md](MODELO.md), baseado no MADR 4.
- **De 300 a 800 palavras. Passou de 1.000? Veja se não são duas decisões e divida.** Passo a passo e detalhe de implementação (medidas, listas de arquivos) ficam no código, no README do módulo ou no CONTRIBUTING, e o ADR aponta para eles.
- **Opções consideradas**: no mínimo duas, com o motivo de cada uma ficar ou sair.
- **Confirmação**: diz como se sabe que a decisão está sendo seguida (teste, CI, revisão).
- Número que muda com o tempo (quantidade de testes, teto do lint, versão de dependência) não vai no texto: aponte para o arquivo que o guarda.

**001–012**: mudança de conceito para planejamento, segurança e deploy (30/10 a 02/11/2026).  
**013–024**: redesenho das telas, casal e regras sugeridas (05/11/2026).

| ADR | Decisão | Repositório |
|-----|---------|-------------|
| [001](001-de-registro-para-planejamento.md) | De registro para planejamento: a torre do mês | Dominio |
| [002](../../../dominio-api/docs/adr/002-desejos-do-mes.md) | Desejos do mês | dominio-api |
| [003](../../../dominio-api/docs/adr/003-limite-semanal-dinamico.md) | Limite semanal dinâmico | dominio-api |
| [004](../../../dominio-api/docs/adr/004-inicio-do-mes-configuravel.md) | Início do mês configurável | dominio-api |
| [005](../../../dominio-api/docs/adr/005-categoria-opcional-e-caixa-a-classificar.md) | Categoria opcional e caixa A classificar | dominio-api |
| [006](../../../dominio-api/docs/adr/006-categorizacao-em-servico-unico.md) | Categorização em serviço único (5 fontes) | dominio-api |
| [007](../../../dominio-api/docs/adr/007-sincronizacao-automatica-da-pluggy.md) | Sincronização automática da Pluggy | dominio-api |
| [008](../../../dominio-api/docs/adr/008-rituais-pwa-e-web-push.md) | Rituais, PWA e web push | dominio-api |
| [009](../../../dominio-api/docs/adr/009-eventos-de-produto-e-admin.md) | Eventos de produto e tela de admin | dominio-api |
| [010](010-vitorias-e-sequencia-no-azul.md) | Vitórias e sequência no azul | Dominio |
| [011](../../../dominio-api/docs/adr/011-endurecimento-de-seguranca-da-api.md) | Endurecimento de segurança da API | dominio-api |
| [012](012-hospedagem-e-ordem-de-publicacao.md) | Hospedagem e ordem de publicação | Dominio |
| [013](013-pagina-corrida-sem-cartoes.md) | Página corrida sem cartões, cor só com significado | Dominio |
| [014](014-navegacao-flutuante-e-voltar.md) | Menu inferior flutuante e Voltar com trilha | Dominio |
| [015](015-hierarquia-da-home.md) | Home de hoje para o mês | Dominio |
| [016](016-componentes-de-formulario-unicos.md) | FormSheet e AppSelect como componentes únicos | Dominio |
| [017](017-bussola-no-lugar-de-estatisticas.md) | Bússola no lugar de Estatísticas | Dominio |
| [018](../../../dominio-api/docs/adr/018-sobra-da-semana-configuravel.md) | Sobra ou excesso da semana configurável | dominio-api |
| [019](../../../dominio-api/docs/adr/019-divisao-das-contas-do-casal.md) | Divisão das contas fixas do casal | dominio-api |
| [020](../../../dominio-api/docs/adr/020-regras-sugeridas-pelo-historico.md) | Regras de categoria sugeridas pelo histórico | dominio-api |
| [021](../../../dominio-api/docs/adr/021-despesa-por-meio-de-pagamento.md) | Gasto do mês soma débito e crédito | dominio-api |
| [022](022-logica-pura-testavel-e-mvvm.md) | Lógica pura testável e MVVM | Dominio |
| [023](../../../dominio-api/docs/adr/023-backend-como-fonte-dos-dados-padrao.md) | Backend como única fonte dos dados padrão | dominio-api |
| [024](../../../dominio-api/docs/adr/024-migrations-somente-aditivas.md) | Migrations somente aditivas | dominio-api |
| [025](../../../dominio-api/docs/adr/025-conexao-pluggy-pelo-widget-e-webhook.md) | Conexão da Pluggy pelo widget e aviso por webhook | dominio-api |
| [026](../../../dominio-api/docs/adr/026-job-de-notificacoes-na-api-e-api-acordada.md) | Job de notificações dentro da API, e API mantida acordada | dominio-api |
| [027](../../../dominio-api/docs/adr/027-fatura-aberta-e-pendencias-pagas-pelo-banco.md) | Fatura aberta como "a pagar" e pendências pagas pelo banco | dominio-api |
| [028](../../../dominio-api/docs/adr/028-saude-da-conexao-e-investimentos-da-pluggy.md) | Saúde da conexão, investimentos e webhook completo da Pluggy | dominio-api |
| [029](../../../dominio-api/docs/adr/029-parcelas-previstas-e-mesma-compra-a-mao.md) | Parcelas previstas na fatura aberta e "é a mesma compra?" no cartão ligado ao banco | dominio-api |
| [030](030-identidade-da-marca.md) | Identidade da marca: "Seu mês no azul.", Torre em D e azul ultramar | Dominio |
| [031](031-reservas-alocadas-em-objetivos.md) | Reservas separadas para objetivos | Dominio + dominio-api |
| [032](032-reserva-por-grupo-sem-cartao.md) | Reserva por grupo (Segurança, Planejado, Futuro), sem cartão obrigatório | Dominio + dominio-api |
| [033](033-composicao-do-saldo-das-reservas.md) | Composição do saldo das reservas, reserva Guardado e ajuste automático | Dominio + dominio-api |
| [034](034-cache-das-leituras-com-tanstack-query.md) | Cache das leituras com TanStack Query e invalidação por domínio | Dominio |
| [035](035-checagem-de-debito-tecnico-no-ci.md) | Checagem de débito técnico em toda mudança: knip, teto do lint e sem TODO | Dominio + dominio-api |
| [036](036-assistente-com-ia-e-conexao-por-mcp.md) | Assistente com IA (chave da própria pessoa) e tools compartilhadas com o MCP | Dominio + dominio-api |
| [037](037-fluxo-de-commits-e-prs.md) | Fluxo de commits e PRs conferido no CI | Dominio + dominio-api |
| [038](038-entrada-demo-e-primeiro-uso.md) | Entrada: página pública, demo, aceite e primeiro uso guiado | Dominio + dominio-api |
| [039](../../../dominio-api/docs/adr/039-dados-de-quem-usa.md) | Dados de quem usa: exportar, sair do casal, excluir, sessões e retenção | dominio-api + Dominio |
| [040](040-conexao-de-outras-ias-por-mcp.md) | Conexão de outras IAs por MCP, com OAuth e token pessoal | Dominio + dominio-api |
