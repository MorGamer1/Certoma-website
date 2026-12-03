/** Blocos de código de exemplo, para ver como se escrevem e para usar nas páginas. */
import { defaultCss, defaultFields, defaultHtml, defaultJs } from '../lib/codeBlockDefaults'

export const exampleCodeBlocks = [
  {
    name: 'Faixa de aviso',
    slug: 'faixa-de-aviso',
    description: 'Uma frase em destaque com botão opcional. Bom para avisos, feiras e campanhas.',
    html: defaultHtml,
    css: defaultCss,
    js: defaultJs,
    fields: defaultFields,
  },
  {
    name: 'Cartões de texto',
    slug: 'cartoes-de-texto',
    description: 'Um título e uma grelha de cartões (imagem, título, texto e ligação). Mostra como se faz uma lista de itens.',
    html: `<section class="cartoes">
  <div class="container-fluid">
    <div class="row justify-content-center">
      <div class="col-12 col-xxl-10">
        {{#titulo}}<div class="cartoes-titulo t50 poppins light text-center text-uppercase">{{titulo}}</div>{{/titulo}}
        <div class="cartoes-grelha">
          {{#cartoes}}
          <div class="cartao">
            {{#imagem}}<img src="{{imagem}}" alt="{{titulo}}">{{/imagem}}
            <div class="cartao-titulo">{{titulo}}</div>
            <p>{{{texto_html}}}</p>
            {{#link}}<a class="cartao-link" href="{{link}}">Saber mais</a>{{/link}}
          </div>
          {{/cartoes}}
        </div>
      </div>
    </div>
  </div>
</section>`,
    css: `padding: 60px 0;

.cartoes-grelha {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 30px;
  margin-top: 40px;
}
.cartao {
  background: #f5f5f5;
  padding: 24px;
}
.cartao img {
  width: 100%;
  height: auto;
  margin-bottom: 16px;
}
.cartao-titulo {
  font-family: poppins, sans-serif;
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
}
.cartao-link {
  color: #1d3f77;
  text-transform: uppercase;
  letter-spacing: 2px;
  font-size: 13px;
}`,
    js: '',
    fields: `[
  { "name": "titulo", "label": "Título da secção", "type": "text", "default": "Porquê a Certoma" },
  {
    "name": "cartoes", "label": "Cartões", "type": "list",
    "fields": [
      { "name": "imagem", "label": "Imagem", "type": "image" },
      { "name": "titulo", "label": "Título", "type": "text" },
      { "name": "texto", "label": "Texto", "type": "textarea" },
      { "name": "link", "label": "Ligação", "type": "link" }
    ]
  }
]`,
  },
]
