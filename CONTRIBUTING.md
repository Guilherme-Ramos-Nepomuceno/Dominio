# Como contribuir: commits, branches e PRs

Regras do [ADR-037](docs/adr/037-fluxo-de-commits-e-prs.md). O motivo de cada uma está lá; aqui fica o como. Valem para o Dominio e o dominio-api, e para quem faz o commit, pessoa ou agente.

Uma vez por clone, ligue o hook que confere a mensagem ao gravar:

```sh
git config core.hooksPath .githooks
git config rebase.autoSquash true
```

## Branch

- **Um assunto por branch**, com o nome `tipo/assunto`: `feat/assistente-ia`, `fix/cabecalho-celular`, `chore/ci-typegen`. As fatias de um mesmo PRD contam como um assunto.
- **Mudança que também mexe na API** usa uma branch de mesmo nome no `dominio-api`. O E2E do CI procura essa branch; se ela não existir, usa a `main` da API.
- Apareceu outro assunto no meio do caminho (ferramenta, CI, correção alheia)? Ele vai para outra branch, a partir da `main`.
- **Branch que só fica verde com outra** (a correção de dependência sem a qual o CI não passa, por exemplo): faça `git merge` da branch de suporte na principal e abra **um PR só** para a `main`, dizendo no corpo o que veio junto. Não abra PR com base em outra branch.

## Commit

### Assunto

```
tipo(escopo): efeito para quem usa, no presente
```

- **Tipos**: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`, `ci`, `build`, `revert`, `style`.
- **O escopo é obrigatório**, em minúsculas e com hífen: a área do app (`reservas`, `cartoes`, `assistente`, `lgpd`, `ci`, `adr`).
- **No máximo 72 caracteres e sem ponto final.** O PRD e o ADR vão no corpo quando não cabem: `feat(lgpd): exclusão da conta` com `PRD-002, fatia 1` no corpo.
- O assunto descreve **o que a pessoa vê**, não o código: "seletor de mês não some mais", e não "corrige estado do header".

### Corpo

Obrigatório em:

- `fix` e `perf`: diga **a causa**, não só o sintoma;
- qualquer commit com mais de **100 linhas** alteradas (sem contar o lockfile).

O diff já mostra o quê. O corpo diz **por quê**, o que ficou de fora e como foi conferido. Exemplo bom (c8a5cb5):

```
fix(layout): sem rolagem fantasma de 4rem nas telas curtas do celular

A margem de cima do <main> (espaço da barra do celular) vazava para fora da
div min-h-screen e somava 4rem à altura da página. flow-root a mantém
dentro. No desktop o <main> não tem essa margem.
```

### Tamanho e assunto único

- **Referência: até cerca de 400 linhas alteradas por commit.** Acima disso o CI avisa, sem bloquear. Remoção de código morto, renomeação em massa e arquivo gerado passam; diga no corpo por que não deu para dividir.
- **Um assunto por commit.** Sinais de que são dois: a mensagem precisa de uma lista com temas diferentes, ou há um "corrige..." dentro de um `feat`. A correção vira um `fix` à parte.
- Para dividir o que já está alterado: `git add -p`.

### Teste

- Regra nova ou alterada em `lib/` vem **com o teste no mesmo commit**.
- Se o teste ficou na API (por exemplo, a exclusão da conta), o corpo diz onde: `Teste: dominio-api, <arquivo>.test.ts`.

## Ajustes antes da revisão: fixup

Ajuste de algo que ainda não foi revisado não vira um commit novo de "fix: margem maior...". Ele entra no commit que ajusta:

```sh
git commit --fixup=<sha do commit original>
# antes de abrir o PR, ou de pedir revisão de novo:
git rebase -i --autosquash origin/main
```

O CI recusa `fixup!` esquecido. **Depois que o PR foi revisado ou entrou na main, não se reescreve mais**: a correção vira um commit novo.

## PR e main

- **Tudo entra na `main` por PR com o CI verde.** No front, a `main` é protegida no GitHub, inclusive para quem é dono do repositório: só aceita PR com os checks verdes. Na API, a trava entra quando o repositório ficar público (ADR-037); até lá, o merge só acontece com o CI verde.
- **Entra por merge commit, não por squash.** Os commits por assunto ficam inteiros para `git bisect` e `git revert`, e `git log --first-parent main` lê como a lista de PRs.
- O template do PR traz a lista do que conferir antes.

## Checar à mão

```sh
node scripts/check-commits.mjs            # commits de origin/main..HEAD
node scripts/check-commits.mjs main       # contra outra base
```

O CI roda a mesma checagem nos commits do PR gravados a partir de 06/12/2026. Commits anteriores, já publicados, não são reescritos.
