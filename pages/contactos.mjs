import { BASE, aos, sp, socialsRow, field, recaptchaBox, mapEmbed, e } from './_helpers.mjs'

const office = (side, { name, addr, gps, hours, tel, fax, lat, lng }, last) =>
  `<div class="col-12 col-md-6"><div class="iframeMap"${aos(side)}><iframe src="${mapEmbed(lat, lng)}" style="border:0;" loading="lazy" title="Mapa - ${name}"></iframe></div>` +
  sp('60 md-spacer15') +
  '<div class="row justify-content-center"><div class="col-12 col-xxl-8">' +
  `<div class="t25 poppins light text-uppercase"${aos()}>${name}</div>` + sp('30 md-spacer15') +
  `<div class="t18"${aos()}>${addr}</div>` +
  `<div class="t18"${aos()}><span class="semibold">GPS</span>${gps}</div>` + sp('30 md-spacer15') +
  `<div class="bold text-uppercase"${aos()}>SHOWROOM</div>` + sp('15 md-spacer0') +
  `<div class="t18"${aos()}>${hours}</div>` + sp('30 md-spacer15') +
  `<div class="bold text-uppercase"${aos()}>TELEFONE</div>` + sp('15 md-spacer0') +
  `<div class="t18"${aos()}><a href="tel:+351${tel.replace(/\s/g, '')}"><span class="c-gray">(+351)</span> ${tel}</a><br><span class="c-gray">Chamada para rede fixa nacional</span></div>` + sp('30 md-spacer15') +
  `<div class="bold text-uppercase"${aos()}>FAX</div>` + sp('15 md-spacer0') +
  `<div class="t18"${aos()}><a href="fax:+351${fax.replace(/\s/g, '')}"><span class="c-gray">(+351)</span> ${fax}</a></div>` +
  (last ? '' : '<div class="md-spacer30"></div>') + '</div></div></div>'

const dept = [['hand-shake', 'Comercial', 'vendas@certoma.pt'], ['speaker', 'Marketing', 'marketing@certoma.pt'],
  ['calculator', 'Administrativo', 'contabilidade@certoma.pt'], ['assistencia', 'Assistência Técnica', 'posvenda@certoma.pt']]

export default {
  slug: 'contactos',
  title: 'Contactos',
  body: ({ layout }) => `<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('60 md-spacer0')}
<div class="t80 poppins extralight text-uppercase text-center d-none d-md-block"${aos()}>Contactos</div>
${sp('60 md-spacer15')}
<div class="row">
${office('right', { name: 'SEDE', addr: 'Zona Industrial de Viadores, lote 36,<br>3050-481 - Mealhada, Portugal', gps: ` 40. 20' 53'' N 8. 26' 52'' O`,
    hours: '2ª a 6ª feira<br>09h00 - 12h30 | 14h00 - 18h30', tel: '231 947 620', fax: '231 947 621', lat: 40.348056, lng: -8.447778 })}
${office('left', { name: 'FILIAL', addr: 'Rua Comandante Sacadura Cabral, 91, Arm. A, AP 1049,<br>2671-801 - Sto. António dos Cavaleiros, Portugal', gps: ` 38. 49' 4'' N 9. 9' 19'' O`,
    hours: '2ª a 6ª feira<br>09h00 - 12h30', tel: '219 898 950', fax: '219 898 959', lat: 38.817778, lng: -9.155278 }, true)}
</div>
${sp('90 md-spacer60')}
</div></div></div>
<div class="container-fluid bg-lightGray text-center text-md-start"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('90 md-spacer60')}
<div class="row">
<div class="col-12 col-md-6"><div class="row justify-content-center"><div class="col-12 col-xxl-8">
<div class="t50 poppins light text-uppercase"${aos()}>Contacte-nos</div>
${sp('30 md-spacer15')}
<div class="t18"${aos()}><p>Fale connosco. Preencha o formulário para qualquer informação complementar. Daremos resposta o mais breve possível. Ou se preferir envie um email diretamente para um dos nossos departamentos.</p></div>
</div></div></div>
<div class="col-12 col-md-6"><div class="row justify-content-center"><div class="col-12 col-xxl-8">
<div class="md-spacer30"></div>
<div class="bold text-start"${aos()}>SOCIAL</div>
${sp('15')}
${socialsRow(layout)}
${sp('60 md-spacer30')}
<div class="d-flex d-md-block"${aos()}><a class="btnTransparent w-100" href="#contactForm">Preencher o Formulário</a></div>
</div></div></div>
<div class="col-12 col-xxl-10 offset-xxl-1">
${sp('90 md-spacer30')}
<div class="row">
${dept.map(([icon, name, mail], i) => `<div class="col-12 col-md-6 col-lg-3 d-flex align-items-center mb-3 text-start"${aos('up', i * 100)}><div class="contactIcon"><img src="${BASE}/images/${icon}.svg" alt=""></div><div class="ms-4"><div class="bold text-uppercase mb-2">${name}</div><a class="c-blue text-decoration-underline" href="mailto:${mail}">${mail}</a></div></div>`).join('\n')}
</div>
</div>
</div>
${sp('90 md-spacer60')}
</div></div></div>
${sp('30')}
</section>
<section id="contactForm">
${sp('90 md-spacer30')}
<div class="container-fluid">
<div class="row justify-content-center text-center"><div class="col-12 col-lg-10 col-xxl-5 text-center">
<div class="t50 poppins light text-uppercase"${aos()}>Preencha o Formulário</div>
${sp('30')}
<div class="t18"${aos()}></div>
${sp('30')}
</div></div>
<div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-3">
<form class="formBuild" id="formBuild-1" novalidate data-form="contact">
<input type="hidden" name="formid" value="1">
${field('f1-nome', 'NOME*', 'text', ' data-required')}
${field('f1-email', 'EMAIL*', 'email', ' data-required')}
${field('f1-tel', 'TELEFONE*', 'number', ' data-required')}
${field('f1-entidade', 'ENTIDADE*', 'text', ' data-required')}
${field('f1-msg', 'MENSAGEM*', 'textarea', ' data-required')}
<div class="formBuild-input rgpd"${aos()}><label for="f1-rgpd">Autorizo o uso dos meus dados pessoais de acordo com a <a class="c-blue text-decoration-underline" href="${BASE}/politica-de-privacidade">política de privacidade</a>.</label><input id="f1-rgpd" type="checkbox" name="f1-rgpd" data-required></div>
${recaptchaBox}
<button type="submit" id="submitForm-1"${aos()}>Enviar</button>
${sp('15')}
<div class="alert" id="returnResult-1" style="display:none" role="status"></div>
</form>
</div></div>
</div>
${sp('60')}
</section>`,
}
