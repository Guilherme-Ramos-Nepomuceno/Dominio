import type { Metadata } from "next"
import { ContactLine, LegalList, LegalPage, LegalSection } from "@/components/legal/legal-page"

export const metadata: Metadata = {
    title: "Política de privacidade · Destinne",
    description: "Quais dados o Destinne guarda, para quê, com quem e o que você pode fazer com eles.",
}

// Texto a partir do inventário de dados do PRD-002 (seção 5.1). Mudou o que o
// sistema guarda? Atualize aqui e a versão em lib/legal.ts e na API.
export default function PrivacidadePage() {
    return (
        <LegalPage title="Política de privacidade">
            <p>
                O Destinne é um app de planejamento financeiro pessoal e do casal, em fase beta. Esta política explica, sem rodeio,
                quais dados o app guarda, para quê, com quem eles são compartilhados e o que você pode fazer com eles, como pede a Lei
                Geral de Proteção de Dados (Lei 13.709/2018, a LGPD).
            </p>

            <LegalSection title="Quem cuida dos seus dados">
                <p>
                    O Destinne é um projeto independente mantido por Guilherme Ramos Nepomuceno, que é o controlador dos dados no sentido
                    da LGPD. Não vendemos dados e não usamos os seus dados para publicidade.
                </p>
            </LegalSection>

            <LegalSection title="O que guardamos">
                <LegalList
                    items={[
                        <><strong>Conta:</strong> nome, e-mail e a senha, guardada só como hash (nem nós conseguimos lê-la).</>,
                        <><strong>O que você registra:</strong> lançamentos, cartões, faturas, categorias, planos do mês, desejos, reservas, objetivos e regras de categoria.</>,
                        <>
                            <strong>Banco, só se você conectar:</strong> as credenciais da sua conta na Pluggy (criptografadas), as contas e
                            os cartões ligados, os lançamentos e investimentos que chegam do banco e, de cada conta, o nome do titular, o
                            CPF ou CNPJ e o número da conta. Esses dados de titular servem para reconhecer transferências entre as suas
                            contas ou as do casal.
                        </>,
                        <><strong>Casal, só se você aceitar um convite:</strong> a conta compartilhada do casal, os lançamentos dela e os acertos entre vocês.</>,
                        <><strong>Avisos, só se você ligar as notificações:</strong> a inscrição do navegador para receber avisos e o registro dos avisos enviados.</>,
                        <><strong>Uso do app:</strong> eventos como &quot;abriu a tela do plano&quot;, sem valores e sem descrição de lançamentos.</>,
                        <><strong>Aceite:</strong> qual versão destes termos você aceitou e quando.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="Para que usamos, e com que base legal">
                <LegalList
                    items={[
                        <>Para o app funcionar (conta, registros, plano, casal): execução do contrato que você aceita ao criar a conta.</>,
                        <>Para ler o seu banco e para mandar avisos: o seu consentimento, dado ao conectar o banco ou ligar as notificações, e que você pode retirar a qualquer momento.</>,
                        <>Para melhorar o produto (eventos de uso) e não repetir avisos: legítimo interesse, sem valores nem descrições.</>,
                        <>Para provar o seu aceite: cumprimento de obrigação legal.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="Com quem compartilhamos">
                <p>Só com os serviços que fazem o app funcionar, e só o necessário:</p>
                <LegalList
                    items={[
                        <><strong>Vercel:</strong> hospeda as telas do app e mede visitas de forma agregada, sem cookies.</>,
                        <><strong>Render:</strong> hospeda o servidor do app.</>,
                        <><strong>Serviço de banco de dados PostgreSQL em nuvem:</strong> guarda os dados.</>,
                        <><strong>Pluggy:</strong> só para quem conecta o banco. A Pluggy tem a sua própria política de privacidade.</>,
                        <><strong>Serviço de notificações do seu navegador</strong> (Google, Apple ou Mozilla): só para quem liga os avisos.</>,
                        <><strong>A outra pessoa do casal:</strong> só se você aceitar um convite. Ela vê, só para leitura, os seus lançamentos, cartões e reservas pessoais.</>,
                    ]}
                />
                <p>
                    Alguns desses serviços guardam dados fora do Brasil. Essa transferência internacional segue o artigo 33 da LGPD e
                    acontece só para o app funcionar.
                </p>
            </LegalSection>

            <LegalSection title="Por quanto tempo">
                <LegalList
                    items={[
                        <>Os dados da conta ficam enquanto a conta existir. Ao excluir a conta, eles são apagados na hora.</>,
                        <>Os eventos de uso são apagados depois de 12 meses, e o registro dos avisos enviados, depois de 90 dias.</>,
                        <>A conta do casal é apagada quando a última pessoa sai dela.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="O que você pode fazer, sem precisar pedir">
                <LegalList
                    items={[
                        <><strong>Baixar tudo:</strong> Configurações → Conta → Baixar meus dados.</>,
                        <><strong>Corrigir:</strong> nome e e-mail em Configurações; os registros, em cada tela.</>,
                        <><strong>Excluir a conta:</strong> Configurações → Conta → Excluir minha conta. Apaga tudo, sem volta.</>,
                        <><strong>Sair do casal:</strong> Configurações → Família → Sair do casal. O acesso é cortado na hora.</>,
                        <><strong>Desconectar o banco:</strong> na tela Banco. Também dá para retirar o acesso direto na sua conta da Pluggy.</>,
                        <><strong>Desligar os avisos:</strong> em Configurações ou no próprio navegador.</>,
                        <><strong>Sair de todos os aparelhos:</strong> Configurações → Conta.</>,
                    ]}
                />
                <p>
                    Você também pode pedir informação sobre o tratamento dos seus dados ou reclamar à Autoridade Nacional de Proteção de
                    Dados (ANPD).
                </p>
            </LegalSection>

            <LegalSection title="Como protegemos">
                <LegalList
                    items={[
                        <>A conexão com o app é sempre criptografada (HTTPS).</>,
                        <>A senha é guardada só como hash, e as credenciais da Pluggy, criptografadas (AES-256-GCM).</>,
                        <>Cada pessoa só acessa os próprios dados e, se aceitar, os do casal.</>,
                        <>Você pode derrubar todas as sessões abertas a qualquer momento.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="Contato">
                <p>Para qualquer pedido sobre os seus dados pessoais:</p>
                <ContactLine />
            </LegalSection>

            <LegalSection title="Mudanças nesta política">
                <p>
                    Quando esta política mudar de um jeito que você precise saber, a data da versão muda e o app pede o seu aceite de novo
                    antes de seguir.
                </p>
            </LegalSection>
        </LegalPage>
    )
}
