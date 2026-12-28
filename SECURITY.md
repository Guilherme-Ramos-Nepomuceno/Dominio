# Segurança

O Destinne guarda dados financeiros de pessoas reais. Se você achou uma falha, obrigado por avisar, e por avisar em particular.

Esta é a política do front. A da API, no [destinne-api](https://github.com/Guilherme-Ramos-Nepomuceno/destinne-api/blob/main/SECURITY.md), é a mesma. Se não souber de qual lado está a falha, relate em qualquer um dos dois.

## Como relatar

Use o relato privado do GitHub: aba **Security**, botão **Report a vulnerability** ([link direto](https://github.com/Guilherme-Ramos-Nepomuceno/destinne/security/advisories/new)). Só o mantenedor vê o relato.

**Não abra issue pública**, nem PR com a correção antes de combinar: os dois expõem a falha antes de a versão hospedada ser corrigida.

Ajuda no relato:

- o que dá para fazer e com qual acesso (sem conta, com conta comum, membro da conta do casal, cliente MCP);
- os passos, a URL ou a requisição que mostram a falha, e o navegador;
- a versão: o commit, ou "versão hospedada".

A falha corrigida entra num commit normal, e o aviso de segurança no GitHub é publicado depois que a versão hospedada estiver atualizada. Se quiser, seu nome entra nos créditos do aviso.

## O que interessa

- rodar script na página de outra pessoa (XSS): a sessão fica no `localStorage`, então um XSS leva a conta;
- ver ou alterar dados de outra pessoa ou de outra conta do casal;
- levar alguém a aprovar um acesso MCP para um site que não é o que a tela mostra;
- redirecionar para fora do Destinne a partir de um link do Destinne (open redirect);
- dado pessoal em log, na URL, em cache compartilhado ou no histórico do repositório.

## O que fica de fora

- negação de serviço por volume de requisições;
- cabeçalho ausente sem um ataque que dependa dele;
- ataque que exige acesso ao aparelho já desbloqueado da pessoa;
- falhas em serviços de terceiros (Pluggy, Render, Vercel, Neon): relate a eles.

## Como testar

Teste na sua própria instância (o README explica como rodar o front com a API) ou, na versão hospedada, só com contas suas ou com o modo demo. Não acesse dados de outras pessoas, mesmo que a falha permita: pare no primeiro sinal e relate.

## Versões

Só a `main`, que é o que roda na versão hospedada, recebe correção.
