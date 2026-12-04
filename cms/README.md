# Certoma CMS (experimental, local)

Backoffice experimental para o certoma.pt, feito com [Payload CMS](https://payloadcms.com) 3.
Corre **só no teu computador**: sem servidor, sem Docker, sem Cloudflare. A base de dados é um ficheiro SQLite.
Foi desenhado a partir das notas do vault (`Hidromaster Certoma/Website Rebuild/`, notas 04 a 06):
uma página é uma lista de blocos, uma coleção por tipo de conteúdo, e uma caixa de pedidos.

> Estado: experiência. Nada aqui altera o site público nem a recriação da página inicial.

## Arrancar (3 comandos)

Precisas de [Node.js](https://nodejs.org) 22.23.5 ou mais recente (a versão LTS 22 serve).

```bash
cd cms
npm install
npm run seed      # cria a base de dados e carrega o conteúdo da página inicial
npm run dev       # http://localhost:3000  (abre o admin)
```

Entrada no admin (só para desenvolvimento local): `admin@certoma.local` / `certoma-local`.
O primeiro arranque do `dev` demora um pouco porque compila cada ecrã na primeira vez que o abres.

Outros comandos: `npm run reset` apaga a base de dados e os ficheiros enviados (depois `npm run seed` outra vez),
`npm run typecheck` verifica o TypeScript, `npm run generate:types` atualiza `src/payload-types.ts` depois de mudares campos.

## Sem direitos de administrador (Windows)

O projeto não instala nada no sistema (tudo fica na pasta `cms/`), por isso o único passo que costuma pedir administrador é o instalador do Node.js. Dá para o evitar:

1. Abre o **Prompt de Comando** (`cmd`) e escreve `node -v`. Se mostrar `v22.23.5` ou mais recente, salta para "Arrancar".
2. Senão, em [nodejs.org/en/download](https://nodejs.org/en/download) escolhe **Windows Binary (.zip)** (64 bits, versão 22 LTS), em vez do instalador, e extrai para uma pasta tua, por exemplo `C:\Users\o-teu-nome\node`.
3. Em cada janela do `cmd`, antes de começar: `set PATH=C:\Users\o-teu-nome\node;%PATH%` e confirma com `node -v` e `npm -v`. (Para ficar permanente sem admin: "Editar as variáveis de ambiente da conta" e acrescenta a pasta ao `Path` do utilizador.)
4. Depois é o normal: `npm install`, `npm run seed`, `npm run dev`.

Notas:

- Usa o `cmd` e não o PowerShell: o PowerShell pode bloquear o `npm` ("a execução de scripts está desativada"). Se preferires o PowerShell, `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` não precisa de admin.
- O servidor só escuta em `127.0.0.1`, ou seja, só o teu computador o abre. Por isso a firewall do Windows não deve pedir autorização.
- As partes nativas (`sharp`, `libsql`, compilador do Next) vêm pré-compiladas pelo npm, por isso não deve ser preciso instalar compiladores. Não testei em Windows.
- Se for um PC gerido pela empresa, o antivírus, o AppLocker ou o proxy podem bloquear o `node.exe` ou o `npm install`. Nesse caso, corre noutra máquina (por exemplo o teu servidor) e abre o endereço no browser.

## O que já existe

| Menu do admin | O que é |
| --- | --- |
| Páginas | Título, endereço, página-mãe (menu) e **blocos**: banner com vídeo, slider de setores, produtos em destaque, "Descubra o nosso mundo", chamada para ação, texto e imagem, bloco de código, e os das páginas interiores (texto de página, contactos, formulário de contacto). A página `inicio` está montada com os blocos da home atual; `contactos`, `politica-de-privacidade`, `cookies` (a "Política de qualidade") e `avaliacao-de-fornecedores` com os das páginas interiores. |
| Produtos | 47 produtos (45 das listas dos setores + 2 destaques). Rascunho/publicado, destaques e características como listas, galeria, relacionados, transferências, SEO. Guarda o `legacyId` para manter `/produtos/{id}/{slug}`. |
| Categorias | Uma árvore: os 5 setores no topo, 29 subcategorias por baixo. |
| Marcas | Vazio por agora. |
| Pedidos | Caixa de entrada dos formulários. Qualquer pessoa pode **criar** um pedido (`POST /api/requests`), só a equipa os **vê**. |
| Newsletter | Subscritores com data de consentimento. |
| Ficheiros | Imagens, mp4 e PDF. O texto alternativo é obrigatório. |
| Utilizadores | Administrador (tudo) e Editor (conteúdo e pedidos, sem utilizadores nem definições). O primeiro utilizador é sempre administrador. Suporta chave de API para o site. |
| Redirecionamentos | De/Para/301-302. |
| Definições do site, Rodapé, Textos da interface | Empresa, emails por departamento, redes sociais, logótipos, ligações do rodapé, textos fixos PT/EN. |

Português é o idioma por defeito, com inglês como segundo idioma (seletor "Local" no topo). Sem tradução, mostra-se o português.
O admin aparece em português ou inglês conforme o idioma do browser.

## Ver os dados pela API

Com o servidor a correr (conteúdo publicado é público; rascunhos precisam de sessão ou chave de API):

```
http://localhost:3000/api/pages?where[slug][equals]=inicio&depth=1
http://localhost:3000/api/products?where[slug][equals]=ravo-r1
http://localhost:3000/api/categories?where[parent][exists]=false
http://localhost:3000/api/globals/site-settings
```

É daqui que a página inicial estática lê os dados (ver a secção seguinte).

## Ligar o site ao CMS

Com o CMS a correr (`npm run dev`), abre outra janela de comandos, vai à mesma pasta `cms` (com o Node no PATH, como nos passos acima) e corre:

```
npm run site
```

Isto gera `index-cms.html` na pasta de cima (a do `build.mjs`). Só precisa do Node, o mesmo do CMS (não precisa de Python). Equivale a `node ../build.mjs --cms http://127.0.0.1:3000 --out ../index-cms.html`.

Abre `index-cms.html` no browser: é a mesma página inicial, mas feita com o que está no CMS. Sem `--cms`, o `build.mjs` usa os dados fixos de sempre (`node ../build.mjs`).

O que vem do CMS:

- **Blocos da página "Início"**, pela ordem do CMS: banners com vídeo, slider de setores, destaques, "Descubra o nosso mundo". Mudar a ordem, mudar textos, acrescentar um banner novo ou tirar um bloco reflete-se logo na página.
- **Setores, subcategorias e produtos** dos menus grandes (nome, frase curta, imagem, etiqueta de filtro, 100% elétrico, ordem), com os filtros e o título da lista definidos em cada setor ("Título da lista no menu" e "Filtros no menu").
- **Imagens e vídeos**: se o campo "Ficheiros" estiver preenchido usa o ficheiro enviado (servido pelo CMS); senão usa o endereço do site antigo (`legacy…Url`).

### Páginas interiores (Contactos e páginas de texto)

Quatro páginas interiores já vêm do CMS: **Contactos**, **Política de privacidade**, **Política de qualidade** (endereço `cookies`, como no site real) e **Avaliação de fornecedores**. Gera-as com:

```
node ../build-pages.mjs --cms http://127.0.0.1:3000 --out ..
```

(ou `npm run pages` aqui dentro). Cada página é feita de blocos:

- **Texto de página**: título + HTML (campo de código). Serve para políticas e textos corridos. `<script>` e atributos `onclick=`/`onload=` etc. são retirados ao gerar.
- **Contactos (moradas e departamentos)**: moradas com mapa (latitude/longitude), horário, telefone e fax; texto de apresentação; departamentos com email e ícone.
- **Formulário de contacto**: título, campos (nome interno, etiqueta, tipo, obrigatório), consentimento e botão. A recriação só valida no navegador: **não envia nada**.

Só entram as páginas **publicadas** (rascunhos não saem). Uma página do CMS com um bloco que a recriação ainda não desenha é saltada com um aviso. As páginas que ainda não estão no CMS (Sobre nós, Assistência, Aluguer, Pedir orçamento, Recrutamento, Merchandising) continuam em `../pages/*.mjs` e saem iguais, com ou sem `--cms`.

Sem `--cms`, o `build-pages.mjs` usa `src/seed/inner-pages.json`, o mesmo ficheiro que o `npm run seed` carrega para o CMS.

Ainda é fixo no `build.mjs`: rodapé, menu lateral ("Sobre nós", "Notícias"…), logótipos e o botão do telefone. Blocos que o CMS já tem mas a página ainda não desenha ("cta", "texto e imagem") são ignorados com um aviso.

Para confirmar que o CMS e os dados fixos dão as mesmas páginas (a inicial e todas as interiores): `npm run site:check` (com o CMS ligado e com o seed feito).

## Blocos de código (criar blocos novos sem mexer no código do CMS)

Para um bloco que não existe (uma faixa de aviso, cartões, uma grelha de logótipos…) não é preciso programar o CMS: cria-se **dentro do CMS**.

1. No menu, **Conteúdo → Blocos de código → Criar novo**. Dá um nome (o endereço faz-se sozinho).
2. Separador **HTML**: o desenho do bloco, com buracos para o texto. `{{texto}}` põe o conteúdo do campo "texto"; `{{#botaoTexto}}…{{/botaoTexto}}` só aparece se o campo estiver preenchido; `{{^x}}…{{/x}}` só aparece se estiver vazio; numa lista, `{{#cartoes}}…{{/cartoes}}` repete-se por cada cartão (e `{{.}}` ou `{{titulo}}` dentro dele). Com `{{{texto_html}}}` (3 chavetas) um campo de texto comprido sai com quebras de linha.
3. Separador **CSS**: o que está fora de seletores aplica-se à caixa do bloco; o que está dentro só afeta este bloco (o CMS põe o prefixo sozinho).
4. Separador **JavaScript** (opcional): corre uma vez por cada cópia do bloco, com `root` = a caixa do bloco.
5. Separador **Campos**: a lista do que o editor vai preencher, em JSON. Tipos: `text`, `textarea`, `link`, `image`, `number`, `checkbox`, `select` (com `options`) e `list` (com `fields`, uma lista dentro não pode ter outra lista). Exemplo:

```
[
  { "name": "texto", "label": "Texto", "type": "text" },
  { "name": "botaoTexto", "label": "Texto do botão", "type": "text" },
  { "name": "botaoLink", "label": "Ligação do botão", "type": "link" }
]
```

Depois, numa página (por exemplo "Início"): **Adicionar bloco → Bloco de código**, escolhe o bloco no campo "Bloco" e aparece por baixo o formulário com os campos dele (um conjunto de campos por língua). Ao guardar, `npm run site` põe o bloco na página, com o CSS e o JS (uma vez por bloco, mesmo que o uses várias vezes).

Regras de segurança: o HTML do bloco **não executa código** (os `{{…}}` só leem campos; não há lógica nem chamadas), e o texto que o editor escreve é sempre escapado (não entra HTML por um campo). Só administradores criam e mudam blocos de código; os editores só os usam. Erros no HTML ou nos campos aparecem no próprio editor ao guardar; se algo falhar na geração, o bloco é saltado com um aviso e a página não parte.

O seed traz dois exemplos para copiar: "Faixa de aviso" e "Cartões de texto" (com lista de cartões). Eles só existem na base de dados; não estão ainda na página inicial.

Testes do motor dos blocos: `npm test`.

## Mexer na estrutura

Tudo está em `src/`, em ficheiros pequenos:

- `src/collections/*.ts`: cada tipo de conteúdo (campos, textos do admin, permissões).
- `src/blocks/*.ts`: cada bloco das páginas; novos blocos registam-se em `src/blocks/index.ts`.
- `src/globals/*.ts`: definições, rodapé, textos da interface.
- `src/payload.config.ts`: idiomas, base de dados, lista de coleções.
- `src/seed/`: o seed e os dados (`home-data.json`, extraídos do gerador da recriação; o `build.mjs` também os usa como dados fixos; `inner-pages.json` com as páginas interiores, usado também pelo `build-pages.mjs`).
- `../page-blocks.mjs`: transforma os blocos das páginas interiores em HTML (fora do CMS, para o gerador e os testes o poderem usar). Um bloco novo = um ficheiro em `src/blocks/`, registo em `src/blocks/index.ts` e uma função em `page-blocks.mjs`.

Em desenvolvimento, ao gravar um ficheiro o admin atualiza-se e a base de dados SQLite acompanha os campos novos sozinha.
Se um campo antigo estiver a dar problemas, `npm run reset` e `npm run seed` recomeçam do zero.

## Postgres (opcional)

Para testar com Postgres como no servidor, põe no `.env`:

```
DATABASE_URL=postgres://utilizador:palavra-passe@localhost:5432/certoma
```

O resto é igual. Atenção: o modo "a base de dados acompanha os campos" só existe em desenvolvimento.
Para produção com Postgres são precisas migrações (`npm run payload migrate:create`), a tratar quando se for ao servidor.

## O que ainda não existe

- Pré-visualização ao vivo dos blocos de código dentro do admin (hoje vê-se com `npm run site`).
- Ligar o rodapé e o menu lateral ao CMS (a home, os menus de produtos e quatro páginas interiores já estão ligados), as restantes páginas interiores (Sobre nós, Assistência, Aluguer, Pedir orçamento, Recrutamento, Merchandising) e depois passar o `build.mjs` para Astro.
- Guardar na pasta "Ficheiros" as imagens e vídeos que hoje estão em URLs do site antigo (campos `legacy…Url`).
- Formulários do site a gravar em Pedidos, com envio de email primeiro.
- O botão "Pré-visualizar" (precisa da variável `PREVIEW_URL` com o endereço do site local).
- Blocos das restantes páginas (história, testemunhos, pontos de assistência, listas de notícias…), notícias e campanhas como coleções, importação do critec.
- Backups, Docker, deploy no servidor e Cloudflare Access (ficou de propósito para depois).
