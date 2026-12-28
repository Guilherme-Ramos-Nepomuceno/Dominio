# ADR-012: Front na Vercel, API no Render e ordem fixa de publicação

- **Data**: 2026-10-30
- **Revisado**: 2026-12-28
- **Status**: Aceito
- **Decisores**: Guilherme Ramos Nepomuceno
- **Tags**: infraestrutura, deploy

## Contexto e problema

O front e a API são repositórios separados, publicados separadamente. As mudanças de segurança (ADR-011) e de banco (ADR-024) podem derrubar a produção se a configuração ou o banco não estiverem prontos antes do código. O front tinha dois gerenciadores de pacote misturados, o que deixa as instalações imprevisíveis.

## Opções consideradas

- Vercel (front) e Render (API), com ordem de publicação definida
- Um único provedor para os dois
- Publicar cada repositório à medida que fica pronto, sem ordem definida

Para as migrations da API em produção:

- **Job no CI da API que migra e depois chama o deploy hook do Render**: escolhida.
- Pre-deploy command do Render: só existe nos planos pagos.
- Migrar no build: a API usa o `Dockerfile`, e o build não deve receber a senha do banco.
- Migrar ao iniciar a API: roda a cada vez que ela acorda, e uma migration marcada como falha impede até a versão anterior de subir.
- À mão, antes do merge: depende de alguém lembrar, e esquecer o passo derruba a API nova.

## Decisão

- **Front** na Vercel (`destinne.vercel.app`; o endereço antigo, `dominio-fawn.vercel.app`, segue no ar para quem já usa), e **API** no Render, atrás de proxy, por isso `TRUST_PROXY=1`.
- **npm** é o gerenciador de pacotes dos dois repositórios. Só o `package-lock.json` vale.
- **Ordem de publicação:**
  1. variáveis de ambiente no Render (`JWT_SECRET`, `TRUST_PROXY`, `CORS_ORIGINS` quando necessário);
  2. push da branch, que não publica nada;
  3. merge na `main` da API. Com os três checks verdes, o job **Publica** do CI aplica as migrations no banco de produção e chama o deploy hook do Render. O auto-deploy do Render fica desligado, então a API nova nunca sobe antes da migration. Se a migration falha, nada é publicado;
  4. front, depois que a API nova estiver no ar;
  5. teste de login no domínio de produção.
- Configuração do job (segredos e Render): [README da API, seção Publicação](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api#publicação).
- Funcionalidade nova só vai para produção depois de compilar e testar localmente por completo. Scripts de correção de dados podem rodar quando necessário.

### Consequências positivas

- Cada provedor faz o que faz melhor, e o deploy segue sempre o mesmo roteiro.
- Configurar as variáveis antes do merge evita derrubar a API com a validação nova.
- A migration sempre chega ao banco antes do código que precisa dela, sem passo manual.

### Consequências negativas

- A ordem entre API e front ainda é manual: nada impede publicar o front antes da API.
- O banco de produção fica acessível ao CI, por um segredo do environment `production`, que só aceita a `main`.
- O plano gratuito do Render pode "dormir" e deixar a primeira requisição lenta.

## Links

- [ADR-011 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/011-endurecimento-de-seguranca-da-api.md), [ADR-024 (destinne-api)](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/docs/adr/024-migrations-somente-aditivas.md)
