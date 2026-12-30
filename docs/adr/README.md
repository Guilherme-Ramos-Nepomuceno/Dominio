# Architecture Decision Records

A numeração é única entre o front (destinne) e a API (destinne-api), em ordem cronológica. Cada ADR fica no repositório em que a decisão tem mais impacto.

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
| [001](001-de-registro-para-planejamento.md) | De registro para planejamento: a torre do mês | destinne |
| [002](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/002-desejos-do-mes.md) | Desejos do mês | destinne-api |
| [003](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/003-limite-semanal-dinamico.md) | Limite semanal dinâmico | destinne-api |
| [004](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/004-inicio-do-mes-configuravel.md) | Início do mês configurável | destinne-api |
| [005](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/005-categoria-opcional-e-caixa-a-classificar.md) | Categoria opcional e caixa A classificar | destinne-api |
| [006](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/006-categorizacao-em-servico-unico.md) | Categorização em serviço único (5 fontes) | destinne-api |
| [007](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/007-sincronizacao-automatica-da-pluggy.md) | Sincronização automática da Pluggy | destinne-api |
| [008](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/008-rituais-pwa-e-web-push.md) | Rituais, PWA e web push | destinne-api |
| [009](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/009-eventos-de-produto-e-admin.md) | Eventos de produto e tela de admin | destinne-api |
| [010](010-vitorias-e-sequencia-no-azul.md) | Vitórias e sequência no azul | destinne |
| [011](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/011-endurecimento-de-seguranca-da-api.md) | Endurecimento de segurança da API | destinne-api |
| [012](012-hospedagem-e-ordem-de-publicacao.md) | Hospedagem e ordem de publicação | destinne |
| [013](013-pagina-corrida-sem-cartoes.md) | Página corrida sem cartões, cor só com significado | destinne |
| [014](014-navegacao-flutuante-e-voltar.md) | Menu inferior flutuante e Voltar com trilha | destinne |
| [015](015-hierarquia-da-home.md) | Home de hoje para o mês | destinne |
| [016](016-componentes-de-formulario-unicos.md) | FormSheet e AppSelect como componentes únicos | destinne |
| [017](017-bussola-no-lugar-de-estatisticas.md) | Bússola no lugar de Estatísticas | destinne |
| [018](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/018-sobra-da-semana-configuravel.md) | Sobra ou excesso da semana configurável | destinne-api |
| [019](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/019-divisao-das-contas-do-casal.md) | Divisão das contas fixas do casal | destinne-api |
| [020](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/020-regras-sugeridas-pelo-historico.md) | Regras de categoria sugeridas pelo histórico | destinne-api |
| [021](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/021-despesa-por-meio-de-pagamento.md) | Gasto do mês soma débito e crédito | destinne-api |
| [022](022-logica-pura-testavel-e-mvvm.md) | Lógica pura testável e MVVM | destinne |
| [023](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/023-backend-como-fonte-dos-dados-padrao.md) | Backend como única fonte dos dados padrão | destinne-api |
| [024](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/024-migrations-somente-aditivas.md) | Migrations somente aditivas | destinne-api |
| [025](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/025-conexao-pluggy-pelo-widget-e-webhook.md) | Conexão da Pluggy pelo itemId e aviso por webhook | destinne-api |
| [026](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/026-job-de-notificacoes-na-api-e-api-acordada.md) | Job de notificações dentro da API, e API mantida acordada | destinne-api |
| [027](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/027-fatura-aberta-e-pendencias-pagas-pelo-banco.md) | Fatura aberta como "a pagar" e pendências pagas pelo banco | destinne-api |
| [028](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/028-saude-da-conexao-e-investimentos-da-pluggy.md) | Saúde da conexão, investimentos e webhook completo da Pluggy | destinne-api |
| [029](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/029-parcelas-previstas-e-mesma-compra-a-mao.md) | Parcelas previstas na fatura aberta e "é a mesma compra?" no cartão ligado ao banco | destinne-api |
| [030](030-identidade-da-marca.md) | Identidade da marca: "Seu mês no azul.", Torre em D e azul ultramar | destinne |
| [031](031-reservas-alocadas-em-objetivos.md) | Reservas separadas para objetivos | destinne + destinne-api |
| [032](032-reserva-por-grupo-sem-cartao.md) | Reserva por grupo (Segurança, Planejado, Futuro), sem cartão obrigatório | destinne + destinne-api |
| [033](033-composicao-do-saldo-das-reservas.md) | Composição do saldo das reservas, reserva Guardado e ajuste automático | destinne + destinne-api |
| [034](034-cache-das-leituras-com-tanstack-query.md) | Cache das leituras com TanStack Query e invalidação por domínio | destinne |
| [035](035-checagem-de-debito-tecnico-no-ci.md) | Checagem de débito técnico em toda mudança: knip, teto do lint e sem TODO | destinne + destinne-api |
| [036](036-assistente-com-ia-e-conexao-por-mcp.md) | Assistente com IA (chave da própria pessoa) e tools compartilhadas com o MCP | destinne + destinne-api |
| [037](037-fluxo-de-commits-e-prs.md) | Fluxo de commits e PRs conferido no CI | destinne + destinne-api |
| [038](038-entrada-demo-e-primeiro-uso.md) | Entrada: página pública, demo, aceite e primeiro uso guiado | destinne + destinne-api |
| [039](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/039-dados-de-quem-usa.md) | Dados de quem usa: exportar, sair do casal, excluir, sessões e retenção | destinne-api + destinne |
| [040](040-conexao-de-outras-ias-por-mcp.md) | Conexão de outras IAs por MCP, com OAuth e token pessoal | destinne + destinne-api |
| [041](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/041-nome-de-categoria-repetido.md) | Um nome, uma categoria: criar reaproveita e as repetidas se juntam | destinne-api |
