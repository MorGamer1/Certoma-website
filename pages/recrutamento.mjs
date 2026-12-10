import { FILES, aos, sp } from './_helpers.mjs'
import { jobCards } from '../content-pages.mjs'

export default {
  slug: 'recrutamento',
  title: 'Recrutamento',
  // ofertas abertas (CMS › Ofertas de emprego), postas por build-pages.mjs em layout.jobs; sem ofertas, uma frase
  body: ({ layout } = {}) => `<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
<div class="row justify-content-center"><div class="col-12 col-xxl-8">
${sp('90 md-spacer30')}
<div class="t80 poppins extralight text-center text-uppercase"${aos()}>Recrutamento</div>
${sp('60 md-spacer15')}
<div class="t18 text-center"${aos()}><p>É a diversidade dos nossos colaboradores e a sua criatividade que inspira a inovação presente em tudo o que desenvolvemos, potenciando o crescimento da nossa organização. Os nossos critérios de recrutamento são exigentes. Para que a nossa atuação de liderança de mercado seja possível, trabalhamos com os melhores e os mais dinâmicos, mas também os mais ambiciosos.</p><p>Ajude-nos a deixar o mundo melhor do que o encontrámos. Os dados permanecerão confidenciais e só serão utilizados para fins de recrutamento.</p></div>
</div></div>
${sp('90 md-spacer30')}
<div class="t50 text-uppercase light poppins text-center text-md-start"${aos()}>Ofertas</div>
${sp('30 md-spacer15')}
<div class="row">${(layout?.jobs || []).length ? jobCards({ link: (from, path) => layout.link(path) }, 'recrutamento', layout.jobs) : `<div class="col-12"><p class="t18 text-center text-md-start">De momento não temos ofertas abertas. Pode enviar-nos a sua candidatura espontânea.</p></div>`}</div>
</div></div></div>
</section>
<section>
<div class="position-relative"><img class="w-100"${aos('right')} src="${FILES}recrutamento_646e1b5109a79.png" alt="">
<div class="container-fluid ajustRecContent"><div class="row justify-content-center"><div class="col-12 col-xxl-10"><div class="row"><div class="col-12 col-lg-7 col-xxl-5 offset-lg-5 offset-xxl-7">
${sp('90 md-spacer30')}
<div class="t50 poppins light text-uppercase c-white"${aos()}>Envie-nos a sua candidatura espontânea</div>
${sp('30 md-spacer15')}
<div class="t18 c-white"${aos()}><p>A Certoma proporciona crescimento e evolução. Assim, se se identifica com os nossos valores e possui características que vão ao encontro do que pretendemos, envie-nos a sua candidatura espontânea através do preenchimento do formulário.</p></div>
${sp('30 md-spacer15')}
<a class="btnBlue"${aos()} href="https://www.certoma.pt/recrutamento/0">Enviar Candidatura</a>
${sp('30 md-spacer60')}
</div></div></div></div></div>
</div>
</section>`,
}
