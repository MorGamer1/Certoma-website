import { aos, sp } from './_helpers.mjs'

export default {
  slug: 'avaliacao-de-fornecedores',
  title: 'Avaliação de fornecedores',
  body: () => `<section>
${sp('90')}
<div class="container"><div class="row"><div class="col-12">
<div class="poppins t50 light text-uppercase"${aos('left')}>AVALIAÇÃO DE FORNECEDORES</div>
${sp('30')}
<div${aos('left')}><p>A metodologia implementada para avaliação dos nossos fornecedores qualificados tem como objetivo melhorar continuamente o nosso e o vosso desempenho. A avaliação é anual e consiste na análise do cumprimento das condições de cada encomenda efetuada ao longo do ano, permitindo classificar cada fornecedor como:</p>
<p><strong>Apto</strong>, quando reúne todas as condições para ser fornecedor qualificado da Certoma</p>
<p><strong>Apto, mas com reservas</strong>, quando reúne as condições, mas tem dificuldade em cumprir os prazos de entrega e, por essa razão, a empresa terá que programar melhor as encomendas</p>
<p><strong>Não reúne as cond</strong>ições, quando o fornecedor não cumpre o mínimo para ser considerado um fornecedor qualificado. Neste último caso, o fornecedor é eliminado da Lista de Fornecedores Qualificados, ficando, no entanto, como reserva, para casos de necessidade extrema.</p></div>
</div></div></div>
${sp('60')}
</section>`,
}
