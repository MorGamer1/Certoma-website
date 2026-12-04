import { aos, sp } from './_helpers.mjs'

// O texto vem do editor do backoffice: parágrafos com <span style="color:black">, títulos de secção em <strong> com "//".
const S = (t) => `<span style="color:black">${t}</span>`
const H = (t) => `<p><strong>${S(t)}</strong></p>`
const P = (t) => `<p>${S(t)}</p>`
const UL = (...itens) => `<ul>${itens.map((t) => (Array.isArray(t) ? `<li style="text-align:justify">${S(t[0])}</li>` : `<li>${S(t)}</li>`)).join('')}</ul>`
const J = (t) => [t] // item de lista com text-align:justify
const LINK = (href, txt) => `<a href="${href}" target="_blank" rel="noopener"><span style="color:blue">${txt}</span></a>`
const CONTACTO = (intro) => `<p>${S(`${intro}<br>\nPor E-mail:`)} marketing@certoma.pt<br>\n${S('Via Postal: Para a nossa sede, sita na Zona Industrial de Viadores, Lote 36, 3050-481 Mealhada')}</p>`
const COOKIE = (nome, texto, just = true) => `<li${just ? ' style="text-align:justify"' : ''}>${S(`<strong>${nome}</strong> ${texto}`)}</li>`

export default {
  slug: 'politica-de-privacidade',
  title: 'Política de Privacidade',
  body: () => `<section>
${sp('90')}
<div class="container"><div class="row"><div class="col-12">
<div class="poppins t50 light text-uppercase"${aos('left')}>Política de Privacidade</div>
${sp('30')}
<div${aos('left')}>
<p style="text-align:center"><strong>${S('POLÍTICA DE PRIVACIDADE E TRATAMENTO DE DADOS')}</strong></p>
${H('//Objetivo da Política')}
${P('O objetivo desta política é definir de que forma são tratados e utilizados os dados fornecidos, seja através de ferramentas manuais ou automatizadas, de todos os dados pessoais dos colaboradores, clientes, fornecedores, parceiros, visitantes do website e todos os outros cidadãos que possam relacionar-se com a Certoma – Comércio Técnico de Máquinas, Lda.')}
${P('A presente política representa o compromisso da empresa em cumprir os princípios de tratamento e direitos dos titulares de acordo com o espelhado no Regulamento (EU) 2016/679, Regulamento Geral de Proteção de Dados, doravante designado por “RGPD”, relativo à proteção de pessoas singulares no que diz respeito ao tratamento de dados pessoais no âmbito organizacional.')}
${P('Reservamo-nos o direito de melhorar continuamente os nossos métodos de comunicação e comprometemo-nos a exercer sobre esta política uma lógica de melhoria continua.')}
${H('//Âmbito da Política')}
${P('Esta política aplica-se a todos os dados pessoais, sendo que consideramos que dados pessoais são:')}
${UL('“qualquer informação, de qualquer natureza e independentemente do respetivo suporte, incluindo som e imagem, relativa a uma pessoa singular identificada ou identificável”;',
    '“(…) informação relativa a uma pessoa singular identificada ou identificável («titular dos dados»)” sendo que “(…) é considerada identificável uma pessoa singular que possa ser identificada, direta ou indiretamente, em especial por referência a um identificador, como por exemplo um nome, um número de identificação, dados de localização, identificadores por via eletrónica ou a um ou mais elementos específicos da identidade física, fisiológica, genética, mental, económica, cultural ou social dessa pessoa singular.” (Artigo 4º, do RGPD).')}
${P('De acordo com o artigo 2º do RGPD, esta política aplica-se “(…) ao tratamento de dados pessoais por meios total ou parcialmente automatizados, bem como ao tratamento por meios não automatizados de dados pessoais contidos em ficheiros ou a eles destinados.”.')}
${H('//Finalidade do tratamento dos dados')}
${P('Os dados recolhidos pela Certoma destinam-se a:')}
${UL('Execução de contratos, faturação, questionários de satisfação, comunicações com os clientes, fornecedores e outros parceiros de negócios;',
    'Análise estatística;',
    J('Marketing, através do envio de newsletters com informações pertinentes sobre os nossos produtos, recomendações, serviços prestados, últimas entregas, campanhas e outras atividades de marketing, bem como informação generalista sobre os sectores aos quais nos dedicamos;'),
    'Processamento de pedidos de informação/apoio e de eventuais reclamações;',
    'Candidaturas de emprego e constituição de processos de RH.')}
${P('O tratamento da informação recolhida tem como finalidade assegurar os mais elevados níveis de excelência de serviço e comunicação com os nossos clientes e melhorar continuamente a capacidade de satisfazer as suas necessidades.')}
${P('Os dados recolhidos nos formulários dos websites destinam-se ao processamento dos pedidos dos utilizadores, e não serão utilizados para qualquer outro processamento. Caso não autorize o tratamento dos seus dados, não poderemos aceitar o seu registo no website.')}
${H('//Responsabilidades')}
${P('As regras que permitem aos colaboradores ter conhecimento de todas as suas responsabilidades, deveres e formas de atuação constam do Regulamento Interno da empresa, assegurando que a clareza e transparência das normas é transversal a toda a organização.')}
${P('Todos os Colaboradores da Certoma são responsáveis pelo cumprimento das regras definidas, bem como por comunicar ao superior hierárquico qualquer anomalia ou violação desta Política e da proteção de dados.')}
${H('//Quando e como são recolhidos os dados')}
${P('A Certoma recolhe os dados pessoais através de:')}
${UL('Preenchimento de formulários/matrizes, de pedidos de contacto, no website, por e-mail ou em papel;',
    'Solicitação eletrónica de envio de newsletters;',
    'Candidaturas e/ou abertura de processos no âmbito do departamento de recursos humanos;',
    'Contactos presenciais;',
    'Abertura de fichas de cliente, notas de encomenda, faturação e outros processos legais e/ou contabilísticos;',
    'Comunicações através de correio, correio eletrónico, telefone, redes sociais.')}
${P('A Certoma assume que os dados recolhidos foram inseridos, fornecidos ou disponibilizados pelo respetivo titular, e que a sua inserção nas bases de dados foi autorizada pelo próprio, sendo os mesmos verdadeiros e exatos.')}
${P('Os titulares dos dados pessoais são informados se a recolha dos mesmos constitui ou não uma obrigação legal ou contratual ou um requisito necessário para celebrar um contrato, bem como se o titular está obrigado a fornecer os dados pessoais e as eventuais consequências de não fornecer esses dados.')}
${P('Acresce clarificar que apenas serão recolhidos e pedidos os dados estritamente necessários à prestação dos serviços em causa. Os dados pessoais dos Clientes podem ser recolhidos e inseridos pela Certoma em bases de dados automatizadas para a realização de atividades incluídas no âmbito das finalidades da sua recolha e tratamento.')}
${H('//Tempo de conservação dos dados pessoais')}
${P('Os dados pessoais serão objeto de conservação apenas pelo período necessário para as finalidades que motivaram a sua recolha ou o seu posterior tratamento, estando garantido o cumprimento de todas as normas jurídicas aplicáveis em matéria de arquivo.')}
${H('//Direitos dos titulares dos dados')}
${P('Nos termos da legislação em vigor, é garantido ao titular dos dados: o direito de acesso, atualização, retificação ou eliminação dos seus dados pessoais, em qualquer altura, bem como o direito de oposição à utilização dos dados facultados para fins de marketing.')}
${CONTACTO('Para o exercício dos seus direitos, poderá contactar-nos:')}
${H('//Medidas Técnicas e Organizacionais')}
${P('A Certoma adota todas as medidas técnicas e organizacionais necessárias à proteção das informações pessoais que lhe são confiadas, de acordo com o art.º 35 da Constituição da República Portuguesa e no Regulamento Geral de Proteção de Dados 2016/679, de 27/04/2016.')}
${UL(J('Dando acesso a todos os que o solicitem aos seus dados pessoais, permitindo a sua retificação e atualização, e informação da finalidade dos dados;'),
    'Mediante a assinatura de acordos de confidencialidade com os seus colaboradores;',
    J('Os titulares dos dados têm direito a: acesso aos seus dados; pedido de retificação dos dados; eliminação dos dados; limitação do tratamento; portabilidade dos dados; oposição. Contudo, estes direitos podem ser limitados, de acordo com aquilo que está previsto no artigo 23.º do RGPD, principalmente no que diz respeito: segurança do Estado; defesa; segurança pública; situações de inspeção por autoridades de controlo; defesa dos titulares dos dados ou de outrem; execução de ações cíveis;'),
    J('O propósito da recolha e tratamento dos dados é informado no ato do consentimento. Os dados recolhidos de colaboradores, clientes, fornecedores e outros parceiros são utilizados para fins contratuais, legais e contabilísticos;'),
    J('A Certoma informa regularmente os seus Clientes e parceiros de negócios dos produtos/serviços que comercializa, ou quaisquer outras informações consideradas relevantes através de envio de newsletter. A assinatura de newsletters pode ser cancelada pelo titular dos dados a qualquer momento. O armazenamento de dados pessoais que permitem o envio de newsletters pode ser revogado a qualquer momento. Para efeitos de revogação do consentimento ou cancelamento de subscrição, o endereço correspondente pode ser encontrado em cada newsletter;'),
    J('Não haverá transferência de dados pessoais recolhidos pelo serviço de newsletter para terceiros.'))}
${H('//Medidas de segurança')}
${P('A Certoma obriga-se a tomar as medidas de segurança apropriadas contra a destruição, perda, modificação, acesso ou a difusão acidental ou não autorizada e não pode ser responsabilizada por qualquer facto ilícito que não esteja na sua disponibilidade impedir e prever, nomeadamente através de:')}
${UL(J('Uso de mecanismos de encriptação da informação, tanto no seu armazenamento como na sua transmissão;'),
    J('Proteção dos sistemas informáticos por antivírus fidedigno e permanentemente atualizado;'),
    J('Acesso a todos os meios eletrónicos (PC, portáteis, tablets, smartphones, etc.) devidamente protegidos por password ou dados biométricos;'),
    J('Adoção de medidas de segurança físicas e lógicas que entendemos serem indispensáveis à proteção dos dados pessoais dos nossos clientes, ao nível da infraestrutura física da empresa.'))}
${P('Em situação de falha de segurança a Certoma procurará informar a autoridade de controlo nacional (artigo 51.º RGDP) e junto desta entidade solicitar apoio para minimizar os danos decorrentes da falha.')}
${P('A Certoma pode comunicar os seus dados pessoais a terceiros, desde que:')}
<p>${S('·')} ${S('Tenha o consentimento dos utilizadores, de forma inequívoca;')}</p>
${UL(J('Na sequência do cumprimento de uma obrigação legal, de uma deliberação da Comissão Nacional de Proteção de Dados (CNPD) ou de uma ordem judicial;'),
    J('Necessário para a proteção dos interesses vitais dos utilizadores ou qualquer outra finalidade legítima prevista na lei.'))}
${P('Apenas utilizadores devidamente autorizados, definidos com base nos princípios need to know e least privileges, poderão aceder aos recursos e informações disponibilizadas nas bases de dados geridas ou desenvolvidas pela Certoma.')}
${P('O utilizador apenas está autorizado a fazer uso dos conteúdos da nossa aplicação única e exclusivamente para os fins a que se destinam, sendo-lhe expressamente proibido, reproduzir, publicar ou divulgar publicamente, distribuir ou, por qualquer outra forma, tornar os conteúdos acessíveis a terceiros, para fins de comunicação pública ou de comercialização, sendo-lhe ainda vedado proceder a qualquer alteração dos conteúdos.')}
${P('A Certoma garante a eliminação dos dados, assim que estes deixem de ser necessários em termos legais, financeiros e contabilísticos.')}
${H('//Visitas ao website')}
<p>Ao visitar o nosso website, o nosso servidor Web guarda, por norma, entre outros dados sobre o navegador e o sistema operativo utilizado, as páginas da Web visitadas no nosso website e a data da visita. Esta tecnologia não identifica o utilizador, apenas nos permite compilar estatísticas agregadas sobre os nossos visitantes e a sua utilização do website. Utilizamos este tipo de dados para melhorar o conteúdo e a funcionalidade do nosso website e das atualizações por mensagem de correio eletrónico, para melhor entender os nossos clientes e visitantes e para melhorar os serviços que disponibilizamos.<br>\n<br>\n<strong>//Política de cookies</strong></p>
${P('Utilizamos cookies para analisar o comportamento do cliente, administrar o site e recolher informações sobre os utilizadores, com o intuito de personalizar e aprimorar a sua experiência connosco.')}
${P('Um cookie é um pequeno ficheiro de texto armazenado no seu computador ou dispositivos móveis. Os cookies armazenam informações que são usadas para ajudar a fazer com que os sites funcionem. Só podemos aceder aos cookies criados pelo nosso site. Pode controlar os seus cookies ao nível do navegador. Ao desativar os cookies, pode impedir o uso de determinadas funções.')}
${P('Nós usamos cookies para os seguintes fins:')}
<ul>${COOKIE('Cookies necessários', '– são necessários para que possa usar alguns recursos importantes no nosso site. Esses cookies não recolhem nenhuma informação pessoal.', false)}${COOKIE('Cookies de funcionalidade', '– fornecem funcionalidade que torna o uso do nosso serviço mais conveniente e possibilita o fornecimento de recursos mais personalizados. Por exemplo, eles podem lembrar o seu nome e e-mail em formulários.')}${COOKIE('Cookies analíticos', '– são utilizados ​​para monitorizar o uso e o desempenho do nosso site e serviços.')}${COOKIE('Cookies de publicidade', '– são utilizados ​​para fornecer anúncios relevantes de acordo com as suas preferências.')}${COOKIE('Cookies de sessão', '- são temporários, permanecem nos cookies do seu navegador de internet (browser) até sair do site. A informação obtida permite identificar problemas e fornecer uma melhor experiência de navegação.')}</ul>
<p>${S('Usamos o Google Analytics para medir o tráfego no nosso site. O Google tem sua própria Política de Privacidade. Se não pretender que as suas visitas a sítios Web sejam detetadas pelo Google Analytics, aceda a')} ${LINK('http://tools.google.com/dlpage/gaoptout', 'http://tools.google.com/dlpage/gaoptout')}</p>
${H('//Uso de cookies na abertura das nossas newsletters')}
${P('As nossas newsletters podem, para fins estatísticos, conter um único "pixel" que nos permite saber se são abertas e verificar os cliques através de links ou anúncios dentro da newsletter. O utilizador tem sempre a possibilidade de desativar o envio da newsletter no próprio documento.')}
<p>${S('Os cookies armazenados no seu computador podem ser removidos através das configurações do seu navegador. Para obter mais informações sobre os cookies, incluindo para saber que cookies foram instalados e como podem ser geridos e eliminados, consulte')} ${LINK('http://www.allaboutcookies.org/', 'www.allaboutcookies.org')}${S('.')}</p>
${H('//Alterações à Política de privacidade')}
${P('Reservamo-nos o direito para atualizar e alterar a nossa política a qualquer altura, sendo da nossa responsabilidade informar os clientes das alterações que alterem o consentimento alcançado anteriormente, ficando ao critério destes a continuidade do ato contratual.')}
${P('Caso sejam realizadas alterações materiais a esta política, os clientes serão notificados por e-mail ou através de uma notificação no nosso website.')}
${H('//Questões e Sugestões')}
${P('A recolha e o tratamento de dados pessoais serão efetuados de acordo com a legislação aplicável e vigente, e em consonância com as orientações da Comissão Nacional de Proteção de Dados.')}
${P('Qualquer questão relativa à recolha e ao tratamento da informação dos Clientes Certoma será regida pela lei em vigor.')}
${CONTACTO('Para saber mais sobre a forma como a Certoma trata os seus dados pessoais, ou para esclarecer qualquer dúvida, reclamação ou comentário sobre a Política de Privacidade, por favor entre em contacto:')}
<p>&nbsp;</p>
<p>&nbsp;</p>
<p>&nbsp;</p>
</div>
</div></div></div>
${sp('60')}
</section>`,
}
