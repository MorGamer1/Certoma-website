import { aos, sp } from './_helpers.mjs'

const li = (t) => `<li><span style="background-color:white"><span style="color:black">${t}</span></span></li>`

export default {
  slug: 'cookies',
  title: 'Política de qualidade',
  body: () => `<section>
${sp('90')}
<div class="container"><div class="row"><div class="col-12">
<div class="poppins t50 light text-uppercase"${aos('left')}>Política de Qualidade</div>
${sp('30')}
<div${aos('left')}><ul>
${[
    'Adotar uma postura de fortíssima orientação para o cliente, no sentido de satisfazer cada vez mais as necessidades por si expressas;',
    'Oferecer aos seus clientes equipamentos, produtos e serviços de qualidade que satisfaçam plenamente as suas expectativas, e que mantenham a empresa como “empresa de referência” no sector, cumprindo os requisitos legais;',
    'Fomentar a formação e atualização profissional de todos os seus colaboradores, pois a sua participação é fundamental na melhoria contínua da eficiência e competência técnica dos seus serviços.',
    'Cumprir os requisitos e melhorar continuamente a eficácia do sistema de gestão da Qualidade.'].map(li).join('\n')}
</ul></div>
</div></div></div>
${sp('60')}
</section>`,
}
