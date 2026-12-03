/** O que um bloco de código novo traz já escrito: um exemplo pequeno que funciona, para mudar em vez de começar do zero. */
export const defaultHtml = `<section class="aviso">
  <div class="container-fluid">
    <div class="row justify-content-center">
      <div class="col-12 col-xxl-10 text-center">
        <p class="aviso-texto">{{texto}}</p>
        {{#botaoTexto}}
        <a class="btnBlue" href="{{botaoLink}}">{{botaoTexto}}</a>
        {{/botaoTexto}}
      </div>
    </div>
  </div>
</section>`

export const defaultCss = `/* Fora de seletores: aplica-se à caixa do bloco. */
background: #f5f5f5;
padding: 60px 0;

/* Dentro: só afeta este bloco (não precisas de prefixos). */
.aviso-texto {
  font-family: poppins, sans-serif;
  font-size: 25px;
  font-weight: 300;
  margin-bottom: 30px;
}`

export const defaultJs = `// Opcional. Corre uma vez por cada cópia do bloco na página; "root" é a caixa do bloco.
// Exemplo: root.querySelector('.aviso-texto').addEventListener('click', function () { alert('Olá'); });
`

export const defaultFields = `[
  { "name": "texto", "label": "Texto", "type": "text", "default": "Escreve aqui o aviso" },
  { "name": "botaoTexto", "label": "Texto do botão", "type": "text" },
  { "name": "botaoLink", "label": "Ligação do botão", "type": "link", "help": "Ex.: /noticias (começa com /) ou um endereço completo" }
]`
