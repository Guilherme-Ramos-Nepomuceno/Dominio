<!-- Regras: CONTRIBUTING.md (ADR-037). Apague o que não se aplica. -->

## O que muda para quem usa

<!-- Uma ou duas frases. Se precisar de "e também", talvez sejam dois PRs. -->

## Como conferir

- [ ] `npm test` e `npm run check:debt`
- [ ] Telas tocadas recapturadas (`npm run telas -- --so=<ids>`), nos dois temas
- [ ] E2E, se mexeu em fluxo coberto

## Antes de pedir revisão

- [ ] A branch trata de **um** assunto (fatias do mesmo PRD contam como um)
- [ ] Ajustes viraram `--fixup` e foram absorvidos (`git rebase -i --autosquash origin/main`)
- [ ] Regra nova em `lib/` tem teste no mesmo commit, ou o corpo diz onde ele está
- [ ] Mudança na API: branch de mesmo nome no `destinne-api`, com PR próprio: <!-- link -->
- [ ] Decisão nova de arquitetura ou produto: ADR <!-- número -->
- [ ] Mudou uma regra que está num ADR (dos dois repositórios)? O ADR foi corrigido neste PR
