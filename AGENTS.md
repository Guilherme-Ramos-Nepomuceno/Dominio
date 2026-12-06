<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Quadro das telas (`npm run telas`)

`npm run telas` tira print de todas as telas e cenas (sheets, diálogos, guia) no modo demo, em celular e desktop, claro e escuro. Compara com a última base aceita e gera `.telas/index.html`, que abre direto do disco. Precisa do `npm run dev` (front na 3001) e da API local (3333) no ar. Se não estiverem, avise em vez de subir.

Ao terminar uma mudança que aparece na tela (`app/`, `components/`, estilos):

1. Recapture só o que a mudança toca: `npm run telas -- --so=<ids> --sem-abrir`. Os ids estão em `scripts/telas/catalogo.mjs`. Mudança global (layout, tema, componente de `components/ui`) pede a rodada completa.
2. Abra os prints que o relatório lista como `mudou`/`nova` (`.telas/atual/<id>--<celular|desktop>--<claro|escuro>.jpg`) e confira os dois temas.
3. Mostre essas telas para a pessoa antes de dizer que está pronto. Aponte qualquer tela que mudou sem ter sido tocada.
4. Não rode `npm run telas:aceitar`: aceitar a mudança como base é decisão de quem revisa.

Tela nova (rota em `app/`) entra sozinha na seção "Sem seção". Dê nome e seção a ela no catálogo. Sheet, diálogo ou painel novo precisa de uma cena no catálogo com os cliques que o abrem.

## Commits e branches (ADR-037)

Siga o `CONTRIBUTING.md`. Em resumo:

- Assunto `tipo(escopo): efeito para quem usa`, com no máximo 72 caracteres. Corpo obrigatório em `fix`/`perf` e acima de 100 linhas.
- Um assunto por commit e por branch. Um assunto novo que aparece no meio vai para outra branch, a partir da `main`: avise em vez de commitar na branch atual.
- Ajuste em commit ainda não revisado: `git commit --fixup=<sha>`, não um commit novo.
- Antes de dizer que terminou, rode `node scripts/check-commits.mjs` e corrija o que ele acusar.

## ADRs (`docs/adr/`)

Os ADRs dizem como o projeto é hoje, nos dois repositórios: leia os da área antes de mexer. Se a mudança altera uma regra escrita num ADR, corrija o ADR no mesmo PR, conforme as regras de `docs/adr/README.md`. Código e ADR em desacordo é defeito: avise.
