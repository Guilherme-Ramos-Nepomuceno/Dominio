import type { Metadata } from "next"
import Link from "next/link"
import { ContactLine, LegalList, LegalPage, LegalSection } from "@/components/legal/legal-page"

export const metadata: Metadata = {
    title: "Termos de uso · Destinne",
    description: "As regras de uso do Destinne durante o beta.",
}

export default function TermosPage() {
    return (
        <LegalPage title="Termos de uso">
            <p>
                Estes termos valem para quem usa o Destinne, um app de planejamento financeiro pessoal e do casal. Ao criar a conta,
                você concorda com eles e com a{" "}
                <Link href="/privacidade" className="font-medium underline underline-offset-4">
                    Política de privacidade
                </Link>
                .
            </p>

            <LegalSection title="O que é o Destinne">
                <p>
                    Um projeto independente, mantido por Guilherme Ramos Nepomuceno e em fase beta. O app ajuda a planejar o mês,
                    acompanhar a semana e entender para onde foi o dinheiro, a partir do que você registra ou do que chega do seu banco.
                </p>
                <LegalList
                    items={[
                        <>O Destinne não movimenta dinheiro, não faz pagamentos e não é banco.</>,
                        <>Os números do app são estimativas feitas a partir dos seus registros. Não são consultoria financeira, contábil nem de investimentos.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="Gratuito durante o beta">
                <p>
                    O Destinne é gratuito enquanto estiver em beta. Se um dia houver cobrança, você será avisado com pelo menos 30 dias de
                    antecedência, nada será cobrado sem o seu aceite e você poderá baixar os seus dados e excluir a conta antes disso.
                </p>
            </LegalSection>

            <LegalSection title="Sua conta">
                <LegalList
                    items={[
                        <>Para criar a conta, você precisa ter 18 anos ou mais.</>,
                        <>A conta é pessoal. Guarde a sua senha e não a compartilhe. Para usar o app a dois, use o convite do casal.</>,
                        <>Você é responsável pelo que registra no app.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="Conexão com o banco">
                <p>
                    Hoje, a conexão com o banco usa a sua própria conta na Pluggy, com as suas credenciais. A conexão direta pelo próprio
                    Destinne está a caminho. Ao conectar, você também segue os termos da Pluggy, e pode desconectar quando quiser.
                </p>
            </LegalSection>

            <LegalSection title="Casal">
                <p>
                    Ao aceitar um convite, a outra pessoa passa a ver os seus lançamentos, cartões e reservas pessoais, só para leitura, e
                    você vê os dela. Vocês podem criar uma conta compartilhada. Qualquer um dos dois pode sair do casal a qualquer momento.
                </p>
            </LegalSection>

            <LegalSection title="Uso aceitável">
                <p>Não é permitido tentar acessar dados de outras pessoas, atacar ou sobrecarregar o serviço, nem usar o app de forma automatizada sem autorização. Contas que fizerem isso podem ser suspensas.</p>
            </LegalSection>

            <LegalSection title="Beta: disponibilidade e limites">
                <LegalList
                    items={[
                        <>Por ser beta, o app pode mudar, ficar fora do ar ou ter erros. Fazemos o possível para que isso não aconteça, mas não há garantia de disponibilidade.</>,
                        <>Recomendamos baixar os seus dados de tempos em tempos (Configurações → Conta → Baixar meus dados).</>,
                        <>Na medida permitida pela lei, o Destinne não responde por decisões financeiras tomadas a partir dos números do app.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="Encerramento">
                <p>
                    Você pode excluir a conta quando quiser, em Configurações → Conta → Excluir minha conta. Se o Destinne for encerrado,
                    você será avisado com antecedência para baixar os seus dados.
                </p>
            </LegalSection>

            <LegalSection title="Mudanças e lei aplicável">
                <p>
                    Quando estes termos mudarem de um jeito que você precise saber, o app pede o seu aceite de novo. Estes termos seguem a
                    lei brasileira, incluindo o Código de Defesa do Consumidor.
                </p>
            </LegalSection>

            <LegalSection title="Contato">
                <ContactLine />
            </LegalSection>
        </LegalPage>
    )
}
