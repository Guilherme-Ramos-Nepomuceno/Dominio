# ADR-030: Identidade da marca: "Seu mês no azul.", ícone Torre em D e azul ultramar

- **Data**: 2026-11-18
- **Revisado**: 2026-12-28
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: marca, ui, produto

## Contexto e problema

O produto mudou de registro para planejamento (ADR-001), mas a marca continuou falando do app antigo. O ícone mostrava barras neon, uma pizza vermelha e receita contra despesa, que é a estatística que a ADR-017 tirou do app. O vermelho do ícone punia antes mesmo de abrir. O app não tinha cor própria (`--primary` é quase preto ou quase branco), e ainda carregava 8 matizes do template (`--chart-1..5`, `--savings`, `--wallet`, `--hobby`) que não significavam nada. O nome antigo, "Domínio", falava de controle, enquanto o produto entrega permissão com calma: quanto dá pra gastar hoje.

## Fatores de decisão

- A marca precisa dizer o que o app faz antes da pessoa abrir.
- Um nome só no app, nos textos e nos repositórios.
- Trocar o nome não pode derrubar quem já usa: sessão, preferências, conexões de banco e de IA.
- A interface continua neutra, com cor só quando ela significa algo (ADR-013 e ADR-015).
- Recompensa sem castigo (ADR-010).

## Opções consideradas

- Nome: "Destinne", "Domínio", "No Azul", "Anil", "Folga".
- Ícone: Torre em D, Mascote, Bússola em D, Horizonte.
- Cor: ultramar "no azul", grafite puro, âmbar.
- Fonte: só Plus Jakarta; Jakarta + Bricolage Grotesque; Jakarta + Fraunces.

## Decisão

**Nome e frases.** O nome é Destinne, e os repositórios são `destinne` e `destinne-api`. A ligação com o planejamento vem do sentido: dar destino ao dinheiro não é se privar, é saber quanto dá pra gastar. São quatro frases, cada uma com um papel fixo (`lib/brand.ts`):

| Papel | Frase | Onde |
|---|---|---|
| Assinatura | Seu mês no azul. | Junto da marca: login, título da página |
| Explicação | Dar destino ao dinheiro não é cortar tudo. É saber quanto dá pra gastar hoje. | Criar conta, descrição do app e do PWA |
| Chamada | Dê destino ao mês. Fique no azul. | Notificação do começo do mês (API, `monthPlanPayload`) |
| Conquista | Seu mês, seu destino. | Plano confirmado e mês fechado no azul (`monthClosedToast`) |

Regras: ao lado da marca, só a assinatura. Nenhuma tela mostra duas frases. A conquista só aparece quando aconteceu, e um mês estourado fecha em tom neutro.

**Onde o nome antigo fica.** Identificadores já gravados fora do código continuam com `dominio`, porque trocá-los quebraria quem já usa. Não são texto de tela, e não devem ser "corrigidos":

- chaves do `localStorage` (`dominio:*`);
- escopos do MCP (`dominio:read`, `dominio:write`), guardados nos acessos já aprovados;
- header `x-dominio-webhook-secret`, registrado na Pluggy;
- e-mails internos das contas de casal e demo (`@internal.dominio.app`, `@demo.dominio.app`);
- usuário, banco e contêiner do Docker local;
- endereço da API no Render, usado pela Pluggy e pelo MCP, e o antigo do app na Vercel, que segue no ar (ADR-012).

**Ícone: Torre em D.** O D de Destinne é feito das camadas da torre do mês: orçamento, grupos e, embaixo, a margem livre em azul-claro. O desenho mestre é `public/brand/icon.svg`, e os PNGs do PWA saem de `scripts/brand-icons.mjs`. No app, o desenho é o `BrandMark` (`components/brand/brand.tsx`).

**Ícone ou só o D.** O ícone completo (fundo azul arredondado com as camadas brancas) aparece só onde é ícone de fato: favicon, PWA e metadados. Dentro do sistema, no cabeçalho, no menu, no login e no carregamento, aparece só o D em torre, na cor da marca (`BrandMark`), com a margem livre mais clara.

**Carregando no próprio D.** Não existe tela de abertura nem de transição, porque as telas já têm skeleton. Enquanto há chamada à API, o D do cabeçalho troca (crossfade) para o D carregando: uma onda de luz sobe pelas camadas, como o plano se montando.

- O contador de chamadas fica no `fetchApi` (`lib/api-activity.ts`), e o `useApiBusy` decide quando animar: só depois de 300 ms, e por pelo menos 1,2 s, para não piscar.
- É só CSS (`.brand-loader*` em `globals.css`). Com `prefers-reduced-motion`, fica parado.

**Marca escrita.** "destinne" em minúsculas, na Bricolage, com o pingo do i em azul como único detalhe de cor (`BrandWordmark`). As medidas do D ao lado da palavra estão em `components/brand/brand.tsx`.

**Cabeçalho.** A marca fica à esquerda e leva para a Home. À direita ficam os avisos, o mês e a conta. No desktop, a marca no topo do menu também leva para a Home.

**Fonte.** A Plus Jakarta Sans é a fonte da interface. A Bricolage Grotesque (`font-display`) entra só no número "Para gastar hoje", nos títulos de tela (`PageHeader`), no título do plano confirmado e na marca.

**Cores.** Cada cor tem um papel, e cor solta do Tailwind não entra:

| Token | Papel |
| --- | --- |
| `--brand` (ultramar: `#2340e8` no claro, `#8199ff` no escuro) | Marca, anel de foco (`--ring`) e ícone da sequência no azul. **Nunca em gráfico.** |
| `--plan-*` | Grupos do plano, as cores de gráfico por categoria. O azul de Essenciais não é o da marca. |
| `--series` | Gráfico de série única, na família do ultramar, sem ser a cor da marca. |
| `--income` | Receita em barra e ponto. |
| `--positive-ink` | Receita e vitória escritas. O `--income` como texto no claro não tem contraste. Verde só para vitória (ADR-010). |
| `--expense` | Estouro (ADR-013). |
| `--destructive` | Erro e exclusão. |
| `--attention` e `--attention-ink` | Atenção: o preenchimento vem sempre com rótulo, e o texto usa o `-ink`. |

- O ponto de "Rascunho" do plano é neutro, para não repetir a cor de Desejos.
- A barra do sistema e a abertura do PWA usam o fundo do tema (`SYSTEM_BAR_COLOR` em `lib/theme.ts`) e mudam quando a pessoa troca o tema no app.

## Consequências

### Positivas

- A cor, o ícone e a frase contam a mesma história: estar no azul.
- O ícone mostra o modelo do produto, e não um enfeite, e continua legível a 29 px.
- Com as frases centralizadas em `lib/brand.ts` e na API, o texto não se espalha.

### Negativas

- O azul é comum entre bancos. A diferença vem do tom e da forma do ícone.
- A chamada fica duplicada na API (`BRAND_CALL`) e precisa ser mantida igual à do app.
- Quem já instalou o PWA pode continuar vendo o ícone antigo até reinstalar, ou até o sistema atualizar o manifesto.

## Links

- [ADR-001](001-de-registro-para-planejamento.md), [ADR-010](010-vitorias-e-sequencia-no-azul.md), [ADR-013](013-pagina-corrida-sem-cartoes.md), [ADR-015](015-hierarquia-da-home.md), [ADR-017](017-bussola-no-lugar-de-estatisticas.md)
- [ADR-008 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/008-rituais-pwa-e-web-push.md)
