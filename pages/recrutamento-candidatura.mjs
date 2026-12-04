import { BASE, ico, aos, sp, field, recaptchaBox } from './_helpers.mjs'

export default {
  slug: 'recrutamento/0',
  file: 'recrutamento-candidatura.html',
  title: 'Recrutamento',
  body: () => `<section>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">
${sp('90 md-spacer15')}
<a class="btnVoltar" href="${BASE}/recrutamento"><span class="bold text-uppercase text-center">Voltar</span><br>${ico('arrow-left')}</a>
</div></div></div>
<div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-lg-10 col-xxl-3">
<div class="t25 poppins light text-center text-uppercase"${aos()}>Formulário de candidatura</div>
${sp('15')}
<div class="t18 text-center"${aos()}>Preencha o formulário abaixo e anexo os ficheiros necessários.</div>
${sp('15')}
<form class="formBuild" id="formBuild-3" novalidate data-form="application">
<input type="hidden" name="formid" value="3">
${field('f3-nome', 'Nome*', 'text', ' data-required')}
${field('f3-email', 'Email*', 'text', ' data-required')}
${field('f3-tel', 'Telefone*', 'number', ' data-required')}
<div class="formBuild-input ofertaInput"${aos()}><input id="f3-oferta" type="hidden" name="f3-oferta"></div>
<div class="formBuild-input"${aos()}><input class="inputfile" id="f3-cv" type="file" name="f3-cv"><label class="inputFileLabel" for="f3-cv">Anexar CV${ico('file', 'ms-2')}</label></div>
<div class="formBuild-input rgpd"${aos()}><label for="f3-rgpd">Autorizo o uso dos meus dados pessoais de acordo com a <a class="c-blue text-decoration-underline" href="${BASE}/politica-de-privacidade">política de privacidade</a>.</label><input id="f3-rgpd" type="checkbox" name="f3-rgpd" data-required></div>
<div class="formBuild-input d-flex justify-content-center justify-content-md-start"${aos()}><iframe width="304" height="78" title="reCAPTCHA (marcador)" srcdoc="&lt;body style=&quot;margin:0;font:13px/1.3 Roboto,Arial,sans-serif;color:#555;background:#f9f9f9;border:1px solid #d3d3d3;border-radius:3px;box-sizing:border-box;height:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center&quot;&gt;reCAPTCHA&lt;small style=&quot;font-size:10px;color:#999&quot;&gt;(não incluído na recriação)&lt;/small&gt;"></iframe></div>
<button type="submit" id="submitForm-3"${aos()}>Enviar</button>
${sp('15')}
<div class="alert" id="returnResult-3" style="display:none" role="status"></div>
</form>
${sp('90 md-spacer60')}
</div></div></div>
</section>`,
}
