import { BASE, FILES, ico, aos, sp } from './_helpers.mjs'

const img = (f, alt = '', extra = '') => `<img${extra} src="${FILES}${f}" alt="${alt}">`

const MARCAS = [
  ['logo_baroclean_intro_65b8eb9f71c43.png', 'Baroclean'], ['Logo_BeachTech_rouge_65b90d5644c5e.jpg', 'BEACHTECH'],
  ['disablogo_65b90dae66fc1.jpg', 'DISAB'], ['enz360x250_65b90d70213b3.jpg', 'ENZ'], ['Glutton_65b8eb7c3ec77.jpg', 'Glutton'],
  ['LOGO_MULLER_65b8eb627ca21.png', 'Muller'], ['Logo_NOREMAT_(cartouche_gris_7.01.15)_65b90c914a148.jpg', 'NOREMAT'],
  ['Logo_Rausch_65b90ce9be7d6.png', 'RAUSCH'], ['CampanhaAtivo_3_65cc8cc53e989.png', 'RAVO'], ['rcmlogo1_65b8eb9896f08.png', 'RCM'],
  ['Vonroll_65b90cc4dd966.png', 'VONROLL']]

const FUNDO = 'Ativo_3_65b3f1ccc62a9.jpg'
const CALIBRI = (txt, size = '12pt', fam = 'Calibri,sans-serif') =>
  `<span style="font-size:${size}"><span style="font-family:${fam.replace(/"/g, '&quot;')}">${txt}</span></span>`

/** Linha do tempo: imagem circular + período + resumo (o texto de `titulo` já vem em HTML). */
const PERIODOS = [
  { n: 1, img: '1986_646ce9b31c5d7.png', periodo: '1986 - 1990', resumo: 'A fundação' },
  { n: 2, img: '1990_646cea32c999d.png', periodo: '1991 - 2000', resumo: 'Pioneira na Limpeza Urbana' },
  { n: 3, img: '2000_646cea684cede.png', periodo: '2001 - 2010', resumo: '<span style="font-family:Calibri,sans-serif"><span style="font-size:16px">Consolidação</span></span>' },
  { n: 4, img: '2010_646cea82824a2.png', periodo: '2011- 2020', resumo: 'Notoriedade' },
  { n: 5, img: '2020_646ceaa266f28.png', periodo: 'Presente', resumo: 'Onde estamos hoje' }]

const resumoItem = (p) => `<div class="text-center">${sp('15')}<div class="t25 poppins light text-uppercase c-white titleHoverArrow">${p.periodo}</div>${sp('15')}<div class="t18 c-gray"><p>${p.resumo}</p></div></div>`

const pic = (f) => `<div class="position-relative">${img(f)}</div>`
const bloco = (titulo, corpo) => `<div class="textAreaHistoria"><div class="t50 poppins light text-uppercase">${titulo}</div>${sp('30')}<div class="t18 customList">${corpo}</div></div>`
const dupla = (...fs) => `<div class="imagesDouble">${fs.map(pic).join(sp('30'))}</div>`
const principal = (f) => `<div class="imagesMain">${pic(f)}</div>`

const PAINEIS = {
  1: [
    bloco('1986', '<p>Fundação da Certoma Comércio Técnico de Máquinas, Lda., que se dedica ao comércio e assistência técnica de equipamentos agrícolas:</p><ul><li>pulverizadores</li><li>secadores de cereais</li></ul>'),
    dupla('Digitalizar_646ceaf2c6dbb.png'), principal('certoma1_646ceaf971b4d.png'),
    bloco('1988', '<p>Perspetivando uma crise no setor agrícola, inicia-se na comercialização de equipamentos de limpeza industrial e abandona gradualmente a comercialização de máquinas agrícolas.</p>'),
    dupla('SKMBT_C25008121112320_646cebb5156d1.png', 'CERTOMA_FOTOS_ANTIGAS_646cebb4895a9.png'), principal('Repetição_de_grade_1_646cebb35d129.png')],
  2: [
    bloco('Pioneira na Limpeza Urbana', '<p>' + CALIBRI('1992 - Depois de se implementar no setor de máquinas de limpeza industrial, estende a sua gama às máquinas de limpeza urbana, nomeadamente a comercialização das varredoras RAVO, que estão na base do salto qualitativo e quantitativo da empresa.<br>' +
      '1995 - Abre a sua filial em Lisboa, nas proximidades da Avenida de Roma, que posteriormente transfere para Santo António dos Cavaleiros, onde ainda hoje permanece, com serviços técnicos, administrativos e logística.<br>' +
      '2000 - Transfere a sua sede social para as atuais instalações na Zona Industrial de Viadores, em Mealhada, num espaço com uma área total de 4.320 m2.') + '</p><p>&nbsp;</p>'),
    dupla('Fachada2_65b3d375a8b89.jpg'), principal('frota_65b3d3760a95f.jpg')],
  3: [
    bloco('Consolidação', '<p>' + CALIBRI('2005 - Certificação pela SGS com as normas ISO9001') + '</p>' +
      '<p>' + CALIBRI('2007 - Distinção PME Líder consecutivamente até ao presente. Esta distinção é fruto do empenho de toda uma equipa de trabalho, mas também da confiança que os clientes depositam em nós e que nos faz crescer todos os dias. Integra também o núcleo restrito de fundação da Associação de Empresas Familiares.') + '</p>' +
      '<p>' + CALIBRI('2009 - Aumento do capital social para 750.000,00€', '12.0pt', '"Calibri",sans-serif') + '</p>'),
    dupla('pmelider_65b3d74d868c9.jpg'), principal('EntregaclienteKILO_65b3d3755a747.jpg')],
  4: [
    bloco('', '<p>2014 - Aumento do capital social para 1.000.000,00€</p><p>2016 - Aumento do capital social para 1.250.000,00€</p><p>2017 - Prémio de Melhor Distribuidor e Distribuidor de Excelência Glutton de 2017</p><p>2018 - Prémio de Melhor Distribuidor e Distribuidor de Excelência Glutton de 2018</p><p>2019 - Medalha de Mérito Municipal atribuída pelo Município de Mealhada pelo serviços prestados à comunidade no que diz respeito à economia, à qualidade de vida e felicidade dos cidadãos</p>'),
    dupla('Glutton_Premio2_65b3d4cd4ecf9.jpg', 'PrémiomelhordistribuidorGlutton2_65b3d4ccd2df2.jpg'), principal('Glutton_Premio_65b3d4cc2f4cb.jpg')],
  5: [
    bloco('', '<p>2020 - Distinção PME Excelência. O nosso futuro faz-se de inovação, empenho, flexibilidade, competitividade, profissionalismo e adaptabilidade.</p>' +
      '<p>Parceiro oficial de limpeza no Grande Prémio de Fórmula 1 e no motoGP Portugal 2020, que decorreram no Autódromo Internacional do Algarve - Portimão. Durante os dois eventos a Certoma foi responsável pela limpeza diária da pista, “kerbs”, “Pit lane”, “Paddock” e áreas comuns. Na companhia de varredoras da marca RAVO e varredora industrial da marca RCM “limparam a fundo” ao longo de mais de 180 km de pista percorridos e mais de 60 voltas ao circuito.</p>' +
      '<p>2021 - Fornecimento da primeira varredora urbana de 5m3 totalmente elétrica. Apresenta igualmente a primeira varredora urbana do mundo movida a hidrogénio.</p>' +
      '<p>2022 - Fornecimento da segunda varredora elétrica RAVO eSeries. Fornece ainda as primeiras varredoras urbanas elétricas Glutton ZEN. Encontra-se, assim, na linha da frente da mobilidade elétrica.<br>\n&nbsp;</p>'),
    dupla('ACIDENTE_2_65b3edd0a7672.jpg', '20062020DSCF1304_65b3ee24a5a51.jpg'), principal('PADDOCK_2_65b3edd364da1.jpg')]
}

const painel = (p) => {
  const prox = PERIODOS[p.n]
  const velho = prox
    ? `<div class="oldHistory backgroundAjust" style="background-image: url('${FILES}${FUNDO}')" onclick="openHistory('${prox.n}')"><div class="text-center">${img(prox.img)}${resumoItem(prox)}</div></div>`
    : ''
  return `<div class="historiaFull" id="history-${p.n}"><div class="historiaCloseArea"><div class="closeBtn" onclick="closeHistory()">${ico('times')}</div></div>` +
    `<div class="historiaArea"><div class="fixCloseBtnArea"></div>${PAINEIS[p.n].join('')}${velho}</div></div>`
}

const itemTempo = (p, i) => `<div class="itemHistory${i % 2 ? ' mt-4' : ''}" style="width: 10%" onclick="openHistory('${p.n}')">${img(p.img)}${resumoItem(p)}</div>` +
  (i < PERIODOS.length - 1 ? `<div class="lineHistory${i % 2 ? ' inverted' : ''}" style="width:12.5%"><div></div></div>` : '')

export default {
  slug: 'sobre-nos',
  title: 'Sobre Nós',
  hero: true, // cabeçalho transparente por cima do banner, sem espaço reservado
  body: () => `<section id="bannerAbout"><div class="position-relative">${img('sobrenos_64523eec2ea00.jpg', '', ' class="w-100"')}<div class="bannerSobreNosContent"><div class="t50 poppins extralight text-uppercase text-center c-white"${aos()}>DEDICAMO-NOS AO SETOR DA LIMPEZA URBANA, INDUSTRIAL, LIMPEZA DE PRAIAS, ESPAÇOS VERDES E ÁGUAS E SANEAMENTO.</div></div></div></section>
<section id="brands">
${sp('90 md-spacer60')}
<div class="text-center"><div class="t50 poppins light text-uppercase"${aos()}>Representamos as melhores<br>marcas do mundo</div>
${sp('60 md-spacer30')}
<div class="slideBrands">${MARCAS.map(([f, a]) => `<img class="brandImg" src="${FILES}${f}" alt="${a}">`).join('')}</div></div>
${sp('90 md-spacer30')}
</section>
<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('120 md-spacer30')}
<div class="row">
<div class="col-12 col-md-7 col-xxl-5"${aos('right')}>${img('fachada_65b3c97a4d38d.jpg')}</div>
<div class="col-12 col-md-5 offset-xxl-1">
${sp('90 md-spacer30')}
<div class="poppins t50 light text-uppercase"${aos('left')}>Sobre nós</div>
${sp('30 md-spacer15')}
<div class="t18 textSpacer"${aos('left')}><p>A Certoma é uma empresa especializada que comercializa uma vasta gama de equipamentos e produtos de limpeza e conservação de superfícies industriais e urbanas, ajudando à eliminação dos resíduos sólidos, em resumo, à melhoria da qualidade de vida.</p><p>O Departamento Comercial integra técnicos especializados em todas as áreas de equipamento para aconselhamento dos interessados na busca das melhores soluções.</p></div>
${sp('60 md-spacer15')}
<div class="d-flex align-items-center"${aos('left')}><img src="${FILES}SGSPreto_645240fcdcdc2.svg" alt="" width="96px"><div class="t18 ms-4 certificadoText">A Certoma é uma empresa certificada com as normas ISO 9001.</div></div>
</div>
</div>
</div></div></div>
<div class="md-spacer30 xs-spacer0"></div>
</section>
<section>
<div class="ajustAqualidade"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('60 md-spacer0')}
<div class="row">
<div class="col-12 col-md-6 col-xxl-4 offset-xxl-1 order-2 order-md-1">
${sp('150 md-spacer15')}
<div class="poppins t50 light text-uppercase text-center text-md-start"${aos('right')}>A qualidade aproxima-nos desde 1986</div>
${sp('60 md-spacer30')}
<div class="d-flex flex-column flex-md-row justify-content-between align-items-center align-items-md-end"${aos('right')}>
${[['Compromisso', 'Compromisso'], ['Liderança', 'Liderança'], ['Competencia', 'Competência']].map(([f, n]) => `<div class="text-center mb-4"><img src="${BASE}/images/${f}.svg" alt=""><div class="mt-3 semibold text-uppercase">${n}</div></div>`).join('\n')}
</div>
</div>
<div class="col-12 col-md-6 offset-xxl-1 order-1 order-md-2"${aos('left')}><div class="md-spacer30"></div>${img('RCM_GIGA_VELÓDROMO12_65b3cb63128fc.jpg')}<div class="md-spacer15"></div></div>
</div>
${sp('60 md-spacer30')}
</div></div></div></div>
</section>
<section class="backgroundAjust" style="background-image: url('${FILES}${FUNDO}')">
${sp('150 md-spacer60')}
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="t80 text-center text-uppercase poppins extralight c-white"${aos()}>A Nossa História</div>
${sp('30 md-spacer15')}
<div class="t18 c-white text-center"${aos()}></div>
${sp('90 md-spacer30')}
<div class="d-flex flex-column flex-lg-row justify-content-between"${aos()}>
${PERIODOS.map(itemTempo).join('\n')}
</div>
</div></div></div>
${sp('150 md-spacer60')}
${PERIODOS.map(painel).join('\n')}
</section>`
}
