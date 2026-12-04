import { FILES, ico, aos, sp, mapEmbed } from './_helpers.mjs'

const GMAPS = {
  sede: 'https://www.google.com/maps/place/Certoma+-+Com%C3%A9rcio+T%C3%A9cnico+De+M%C3%A1quinas+Lda/@40.348073,-8.447456,15z/data=!4m2!3m1!1s0x0:0x87804b57e80cbe32',
  filial: 'https://www.google.com/maps/place/Filial+Certoma+-+Com%C3%A9rcio+T%C3%A9cnico+de+M%C3%A1quinas,+Lda/@38.8179564,-9.1549822,15z/data=!4m2!3m1!1s0x0:0x1dec4bedc12f6640',
}

/** Um ponto de assistência: título, morada (com <br>), GPS e botão para o Google Maps. */
const ponto = (nome, morada, gps, url) =>
  `<div class="t25 poppins light text-uppercase">${nome}</div>${sp('30')}
<div class="t18">${morada}</div>
<div class="t18"><span class="semibold">GPS</span> ${gps}</div>${sp('30')}
<a class="btnTransparent" href="${url}" target="_blank" rel="noopener">Ver Google Maps ${ico('arrow-right', 't20 fixLongArrow')}</a>`

/** Bloco de peças: imagem + título + lista. */
const pecas = (img, titulo, itens) =>
  `<div class="col-12 col-md p-0"><img class="w-100" src="${FILES}${img}" alt="">${sp('60')}
<div class="row m-0 justify-content-center"><div class="col-12 col-xxl-8 t18 customList"><p><span class="light poppins t25 text-uppercase">${titulo}</span></p><ul>${itens.map((t) => `<li>${t}</li>`).join('')}</ul></div></div>${sp('60')}</div>`

export default {
  slug: 'assistencia-e-manutencao',
  title: 'Assistência e Manutenção',
  hero: true,
  body: () => `<section>
<div class="position-relative">
<img class="bannerAssistenciaImg w-100" src="${FILES}Ativo_11_65b8e855b1a01.jpg" alt="">
<div class="bannerAssistencia"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="t80 poppins extralight text-uppercase c-white">Assistência<br>e Manutenção</div>
</div></div></div></div>
</div>
</section>
<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('90 sm-spacer30')}
<div class="row">
<div class="col-12 col-md-5"><img class="w-100" src="${FILES}Assis_6475be6c03954.png" alt=""></div>
<div class="col-12 col-md-5 offset-md-1">
${sp('60')}
<div class="t50 poppins light text-uppercase">Equipa especializada</div>
${sp('60')}
<div class="t18"><p>A Certoma assegura um conjunto de serviços de assistência técnica e manutenção em todo o território nacional, através da sua equipa técnica altamente especializada. Assistência em tempo útil e com previsão de custos, o que garante ao cliente ter os equipamentos operacionais no menor tempo possível.</p>
<p>Na condição de representante oficial das marcas comercializadas, a Certoma dispõe de uma equipa técnica constituída por mecânicos e eletricistas, supervisionados por engenheiros mecânicos, formada e atualizada para prestar assistência especializada.</p>
<p>A assistência móvel é composta por várias viaturas-oficina, equipadas com literatura técnica dos equipamentos, stock avançado de peças e consumíveis, aparelhos de medição diversos e ferramentas necessárias ao desempenho da função técnica.</p></div>
</div>
</div>
${sp('90 sm-spacer15')}
</div></div></div>
</section>
<section>
<div class="ajustAqualidade">
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="row">
<div class="col-12 col-md-3 offset-md-1 order-2 order-md-1">
${sp('120 sm-spacer30')}
<div class="t50 poppins light text-uppercase">Locais para manutenção e reparações</div>
${sp('60')}
<div class="t18"><p>Os trabalhos de manutenção e reparação serão efetuados nas instalações do cliente, excepto se a dimensão da reparação justificar a deslocação dos equipamentos às oficinas Certoma em Mealhada ou Sto. António dos Cavaleiros.</p></div>
</div>
<div class="col-12 col-md-6 offset-md-2 order-1 order-md-2"><img class="w-100" src="${FILES}Assisten_6475be77b4e5d.png" alt=""></div>
</div>
${sp('90 sm-spacer15')}
</div></div></div>
</div>
</section>
<section>
${sp('90')}
<div class="container-fluid"><div class="row">
<div class="col-12 col-xl-10"><div class="t50 poppins light text-uppercase text-center">Peças</div>${sp('60')}</div>
<div class="col-12 bg-lightGray"><div class="row">
${pecas('Assiste_6475c29c536e8.png', 'PEÇAS ORIGINAIS', [
    'A nossa gama de peças originais foi desenvolvida de acordo com os elevados padrões de qualidade das nossas representadas e concebiba especificamente para cada equipamento, garantindo uma adaptação perfeita, ótima fiabilidade e vida útil prolongada.',
    'Estes pressupostos traduzem-se numa menor imobilização dos equipamentos dos nossos clientes.'])}
${pecas('Ass_6475c29d5e086.png', 'STOCK AVANÇADO', [
    'Dispomos de um stock avançado de peças que procura atender com máxima rapidez às necessidades dos nossos clientes.',
    'Para tal, dispomos de um serviço de atendimento apto a encontrar a peça ou consumível que procura.'])}
</div></div>
</div></div>
${sp('90')}
</section>
<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="t50 poppins light text-uppercase text-center">Pontos de Assistência</div>
${sp('60')}
<div class="row">
<div class="col-12 col-md-6">
${ponto('SEDE', 'Zona Industrial de Viadores, lote 36,<br>3050-481 - Mealhada, Portugal', "40. 20' 53'' N 8. 26' 52'' O", GMAPS.sede)}
${sp('60')}
${ponto('FILIAL', 'Rua Comandante Sacadura Cabral, 91, Arm. A, AP 1049,<br>2671-801 - Sto. António dos Cavaleiros, Portugal', "38. 49' 4'' N 9. 9' 19'' O", GMAPS.filial)}
${sp('60')}
</div>
<div class="col-12 col-md-6"><div class="fixMap"><p><iframe src="${mapEmbed(40.348073, -8.447456)}" width="100%" height="580" style="border:0;" loading="lazy" title="Mapa - Pontos de Assistência"></iframe></p></div></div>
</div>
</div></div></div>
${sp('60 sm-spacer30')}
</section>`,
}
