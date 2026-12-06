# ADR-037: Fluxo de commits e PRs conferido no CI

- **Data**: 2026-12-06
- **Revisado**: 2026-12-06
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: qualidade, git, CI, processo
- **Repositórios**: Dominio + dominio-api

## Contexto e problema

A revisão dos 60 últimos commits do Dominio (06/12/2026) achou mensagens boas, que explicam o porquê, mas um histórico difícil de revisar e de reverter:

- **commits grandes demais**: f955a05 (73 arquivos, quatro assuntos), 189045d (61 arquivos, nove assuntos e uma correção dentro de um `feat`);
- **sequências de ajuste** no mesmo lugar: cinco commits no cabeçalho do celular em 18/11, três de CI seguidos em 29/11;
- **branch com assuntos misturados**: só 2 dos 16 commits da `feat/assistente-ia` são do assistente;
- **cerca de 25 commits direto na `main`** até 24/11, e a `main` sem proteção;
- **assunto sem padrão** (até 105 caracteres, escopo só nos commits recentes) e 17 commits sem corpo, entre eles uma correção de segurança (31e832a);
- **exclusão da conta (b5ffbda) sem teste** no front.

O CI confere o código, não o histórico, e regra que depende de memória não se sustenta (ADR-035). Parte dos commits é feita por agente, que segue o que está escrito.

## Fatores de decisão

- O histórico serve para `git bisect`, `git revert` e `git blame` meses depois.
- O projeto tem uma pessoa só: processo pesado não dura.
- As branches são casadas entre os repositórios: o E2E usa a branch da API que tem o mesmo nome.
- Não entra dependência nova quando um script curto resolve (ADR-035).

## Opções consideradas

1. **Só a convenção escrita**: custo zero, mas foi assim que os problemas acima apareceram.
2. **commitlint + husky**: é o padrão de mercado para o formato da mensagem. São duas dependências que não cobrem tamanho, corpo nem teste, e o husky se instala pelo `prepare`, que roda também no build da Vercel.
3. **Squash de todo PR**: deixa a `main` limpa sem esforço. Em troca, junta as fatias do PRD-002 num commit só e deixa o `bisect` grosseiro.
4. **Script próprio no CI, hook local, `main` protegida e merge commit.**

## Decisão

**Opção 4.** As regras completas ficam no [CONTRIBUTING.md](../../CONTRIBUTING.md). O essencial:

- **Uma branch, um assunto**, com o nome `tipo/assunto`. Quando a mudança mexe na API, a branch tem o mesmo nome nos dois repositórios.
- **Branch que só fica verde com outra:** a branch de suporte é mesclada na principal, e as duas entram num PR só para a `main`. Não há PR empilhado sobre outra branch.
- **Tudo entra por PR com o CI verde**, numa `main` protegida, por **merge commit**.
- **O assunto segue `tipo(escopo): efeito`**, com escopo obrigatório e no máximo 72 caracteres.
- **O corpo é obrigatório** em `fix` e `perf` (para dar a causa) e em qualquer commit com mais de 100 linhas alteradas.
- **Um assunto por commit**, com cerca de 400 linhas alteradas como referência ([Google, *Small CLs*](https://google.github.io/eng-practices/review/developer/small-cls.html)).
- **Ajuste antes da revisão vira `--fixup`** e é absorvido com `--autosquash`. Depois da revisão, a correção vira um commit novo.
- **Regra nova em `lib/` (no front) ou código novo em `src/` (na API) vem com o teste no mesmo commit**, ou o corpo diz onde o teste está.

## Confirmação

O `scripts/check-commits.mjs` roda nos PRs dos dois repositórios: no front, no job "Tipos, testes de regra e débito técnico"; na API, no job "Tipos e testes de unidade". A cópia da API cobra o teste por `src/` e `*.spec.ts`, no lugar de `lib/` e `*.test.ts`.

**Bloqueia o PR:**

- formato do assunto;
- escopo;
- assunto com mais de 72 caracteres;
- `fixup!` esquecido;
- corpo que falta.

**Só avisa:**

- commit com mais de 400 linhas;
- `lib/` (no front) ou `src/` (na API) mudou sem teste.

O hook `.githooks/commit-msg` faz a mesma checagem na hora de gravar o commit.

A regra vale a partir desta data: os commits já publicados não são reescritos.

**A `main` do front é protegida no GitHub,** inclusive para o dono:
- só aceita PR;
- o PR só entra com os três checks verdes: tipos, testes e débito; build; E2E;
- push direto, push forçado e apagar a `main` são recusados.

Na API, a mesma trava entra quando o repositório ficar público, porque o plano grátis do GitHub não a oferece em repositório privado. Até lá, a regra é a mesma, mas depende de só fazer o merge com o CI verde.

## Consequências

### Positivas

- O histórico pode ser revertido por assunto, e o `git log --first-parent main` lê como a lista de PRs.
- Formato e corpo deixam de depender de memória, inclusive nos commits do agente.

### Negativas

- Escrever o corpo e dividir os commits custa tempo, mesmo em mudança pequena.
- 72 caracteres apertam o assunto em português: o PRD e o detalhe vão para o corpo.
- O hook precisa ser ligado à mão em cada clone (`git config core.hooksPath .githooks`). Sem ele, o erro só aparece no CI.
- A proteção da `main` vale também para o dono: até um hotfix passa por PR e espera o CI.
- É um script próprio para manter, com uma cópia em cada repositório: mudar a regra é mudar as duas.

## Links

- [ADR-035](035-checagem-de-debito-tecnico-no-ci.md)
- [CONTRIBUTING.md](../../CONTRIBUTING.md)
- [Conventional Commits 1.0.0](https://www.conventionalcommits.org/pt-br/v1.0.0/)
