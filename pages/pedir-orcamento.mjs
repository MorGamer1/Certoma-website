import { BASE, aos, sp, field, recaptchaBox } from './_helpers.mjs'

export default {
  slug: 'pedir-orcamento',
  title: 'Pedir Orçamento',
  body: () => `<section>
${sp('90')}
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-md-10 col-lg-8 col-xxl-3">
<div class="t25 poppins light text-center text-uppercase"${aos()}>Pedido de orçamento ou demonstração</div>
${sp('30')}
<div class="t18 text-center"${aos('up', 100)}></div>
${sp('30')}
<div class="t25 poppins light text-center text-uppercase"${aos('up', 300)}>Preencha o formulário</div>
${sp('30')}
<form class="formBuild" id="formBuild-4" novalidate data-form="quote">
<input type="hidden" name="formid" value="4">
${field('f4-nome', 'NOME*', 'text', ' data-required')}
${field('f4-email', 'EMAIL*', 'email', ' data-required')}
${field('f4-tel', 'TELEFONE*', 'number', ' data-required')}
${field('f4-entidade', 'ENTIDADE/EMPRESA*', 'text', ' data-required')}
<div class="formBuild-input orcamentoInputProduct"${aos()}><input id="f4-produto" type="hidden" name="f4-produto"></div>
<div class="formBuild-input rgpd"${aos()}><label for="f4-rgpd">Autorizo o uso dos meus dados pessoais de acordo com a <a class="c-blue text-decoration-underline" href="${BASE}/politica-de-privacidade">política de privacidade</a>.</label><input id="f4-rgpd" type="checkbox" name="f4-rgpd" data-required></div>
${recaptchaBox}
<button type="submit" id="submitForm-4"${aos()}>Enviar</button>
${sp('15')}
<div class="alert" id="returnResult-4" style="display:none" role="status"></div>
</form>
</div></div></div>
${sp('90')}
</section>`,
}
