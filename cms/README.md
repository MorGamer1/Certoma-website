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
| Páginas | Título, endereço, página-mãe (menu) e **blocos**: banner com vídeo, slider de setores, produtos em destaque, "Descubra o nosso mundo", chamada para ação, texto e imagem, bloco de código, e os das páginas interiores (texto de página, contactos, formulário de contacto). A página `inicio` está montada com os blocos da home atual; `contactos`, `pedir-orcamento`, `politica-de-privacidade`, `cookies` (a "Política de qualidade") e `avaliacao-de-fornecedores` com os das páginas interiores. |
| Produtos | 47 produtos (45 das listas dos setores + 2 destaques). Rascunho/publicado, destaques e características como listas, galeria, relacionados, transferências, SEO. Guarda o `legacyId` para manter `/produtos/{id}/{slug}`. |
| Categorias | Uma árvore: os 5 setores no topo, 29 subcategorias por baixo. |
| Marcas | Vazio por agora. |
| Pedidos | Caixa de entrada dos formulários. Qualquer pessoa pode **criar** um pedido (`POST /api/requests`), só a equipa os **vê**. Os pedidos de orçamento têm ainda a **categoria** escolhida e o **texto livre** do campo "Produto de interesse" (para quando a pessoa escreve um modelo que não está na lista). |
| Newsletter | Subscritores com data de consentimento. |
| Ficheiros | Imagens, mp4 e PDF. O texto alternativo é obrigatório. |
| Utilizadores | **Proprietário** (tudo), **Administrador** (gere Editores, as suas permissões e chaves) e **Editor** (só o que a tabela de permissões da conta deixar). O primeiro utilizador é sempre Proprietário. Ver [Contas, permissões e chaves](#contas-permissões-e-chaves-api-e-mcp). |
| Acessos › Chaves de acesso | Chaves REST e MCP, uma por pessoa/ferramenta, cada uma com os seus limites. Só administradores. |
| Redirecionamentos | De/Para/301-302. |
| Definições do site, Rodapé, Textos da interface | Empresa, emails por departamento, redes sociais, logótipos, ligações do rodapé, textos fixos PT/EN. |

Português é o idioma por defeito, com inglês como segundo idioma (seletor "Local" no topo). Sem tradução, mostra-se o português.
O admin aparece em português ou inglês conforme o idioma do browser.

## Contas, permissões e chaves (API e MCP)

Pensado para que várias pessoas da empresa editem o site (também por API ou por uma IA via MCP) sem dar a todas acesso a tudo.

### Papéis

| Papel | Pode |
| --- | --- |
| **Proprietário** | Tudo. Cria Administradores e Editores, gere todas as chaves. Há sempre pelo menos um (não se apaga nem se despromove o último). |
| **Administrador** | Todo o conteúdo, mais: criar/apagar **Editores**, definir as permissões deles e criar/gerir as **chaves dos Editores**. Não mexe em Proprietários nem noutros Administradores. |
| **Editor** | Só o que a tabela de permissões da sua conta indicar. Não vê utilizadores nem chaves. |

Só Proprietário/Administradores veem "Utilizadores", "Chaves de acesso" e "Blocos de código" (que correm no site, por isso são sempre privilegiados).

### Permissões de um Editor

Em **Utilizadores › (conta) › Permissões** há uma tabela: por tipo de conteúdo, **Ver, Criar, Editar, Apagar** e, onde existem rascunhos (Páginas, Produtos), **Publicar**. Há predefinições (Nada, Só ver, Edita rascunhos, Editor, Tudo).

- Qualquer ação implica **Ver**.
- **Publicar** é independente: quem não pode publicar grava **rascunhos** (o admin e a API recusam "publicado" e "despublicar" com uma mensagem clara) e alguém com permissão publica depois.
- Contas de Editor **antigas** (sem tabela guardada) mantêm o comportamento de sempre: tudo, exceto Definições do site e Rodapé. A tabela passa a valer quando a guardares.
- O conteúdo **publicado** continua público (é o que o site lê); as permissões controlam rascunhos, escrita e dados privados (Pedidos, Newsletter, CVs).

### Chaves de acesso (API e MCP)

**Acessos › Chaves de acesso › Criar**: escolhe a conta, o nome, os canais (**REST** e/ou **MCP**), uma validade opcional e os **limites da chave** (a mesma tabela). A chave é mostrada **uma só vez** ao gerar; guarda-a.

- Regra: a chave **nunca pode mais do que a conta** (efetivo = conta ∩ limites). Uma chave pode ser mais restrita, por exemplo só notícias.
- Desligar a chave (`Ativa`), tirar um canal ou deixá-la expirar corta o acesso logo.
- A conta de uma chave não se muda depois de criada. Apagar uma conta apaga as suas chaves.
- Administradores só criam chaves para Editores; as de Administradores/Proprietários são do Proprietário.
- Chaves pessoais no próprio utilizador só existem para Proprietários (ferramentas do servidor). Para pessoas usa sempre Chaves de acesso.

**REST**

```
curl -H "Authorization: access-keys API-Key <chave>" "https://<cms>/api/pages?draft=true"
curl -X PATCH -H "Authorization: access-keys API-Key <chave>" -H "Content-Type: application/json" \
     -d '{"title":"Novo título"}' "https://<cms>/api/pages/6?draft=true"
```

Usa sempre `?draft=true` ao gravar, para não publicar por engano.

**MCP** (Claude, Cursor…): endereço `https://<cms>/api/mcp`, cabeçalho `Authorization: Bearer <chave>`. Por exemplo:

```
claude mcp add --transport http certoma https://<cms>/api/mcp --header "Authorization: Bearer <chave>"
```

A IA só vê as ferramentas permitidas pela chave (ex.: `findPages`, `updatePages`, `createNews`); sem permissão não existe ferramenta, e a ação "apagar" só aparece se a conta e a chave o permitirem.

### Testar

```
npm test                              # regras puras (rápido)
npm run dev                           # noutra janela, com seed feito
node scripts/test-permissions.mjs     # ~90 verificações REST + MCP; cria e apaga contas "zz-teste"
```

### Atualizar um CMS que já existe (Docker)

Não é preciso fazer nada à mão: ao arrancar, `docker/cms-entrypoint.sh` sincroniza a estrutura (acrescenta as tabelas novas, sem apagar dados) e o **Administrador mais antigo passa a Proprietário** se ainda não houver nenhum. Instala-se a nova dependência `@payloadcms/plugin-mcp` com `npm ci` (já no `package-lock.json`).

## Leads → CRM (envio automático)

Cada lead que chega pelos formulários do site (orçamento, contacto, «liguem-me grátis», pedido de catálogo) é gravada
primeiro no CMS e **depois enviada sozinha ao CRM**, como um doc Markdown muito leve. O CRM não precisa de perguntar nada.
Candidaturas (recrutamento) e newsletter **não** vão para o CRM.

**Ligar** (variáveis de ambiente do CMS; sem `CRM_URL` nada é enviado e a lead fica «Não enviada»):

| Variável | Para quê |
|---|---|
| `CRM_URL` | endereço do CRM que recebe as leads (`POST`, `http://` ou `https://`) |
| `CRM_API_KEY` | enviada em `Authorization: Bearer …` |
| `CRM_SIGNING_SECRET` | opcional: assina o corpo para o CRM confirmar quem enviou |
| `CRM_MAX_PER_HOUR` | opcional (120): teto de envios automáticos por hora; acima disso as leads ficam gravadas e dá para «Reenviar» |

**O pedido que o CRM recebe** (`POST CRM_URL`, corpo = o doc, `Content-Type: text/markdown; charset=utf-8`):

- `Authorization: Bearer <CRM_API_KEY>`
- `Idempotency-Key: certoma-lead-<id>`: o mesmo id pode chegar mais de uma vez (reenvio ou repetição): **o CRM deve ignorar/atualizar, não duplicar**
- `X-Certoma-Event`: `lead.created` (automático) ou `lead.resent` (botão «Reenviar»)
- `X-Certoma-Timestamp` (segundos Unix) e, se houver segredo, `X-Certoma-Signature: sha256=<hex>` = HMAC-SHA256 de `"<timestamp>.<corpo>"`
- resposta `2xx` = recebida. `5xx`, `408`, `425`, `429` ou sem resposta em 5 s: repete daqui a 10 s e a 60 s; outros `4xx`: recusa definitiva (não repete) e o erro fica no pedido

**O doc** (`schema: certoma-lead/v1`): o 1.º bloco entre `---` é YAML, com **todas as chaves sempre presentes** (`null` quando vazio) e
todo o texto entre aspas duplas; a mensagem escrita pela pessoa fica só no corpo, sob `## Mensagem`.

```markdown
---
schema: "certoma-lead/v1"
id: 42
type: "quote"            # quote | contact | callback | catalogue
status: "new"
language: "pt"           # pt | en
created_at: "2026-12-16T15:58:00.000Z"   # UTC
name: "Ana Silva"
email: "ana@exemplo.pt"
phone: "+351912345678"
company: null
product_slug: "cabine-pressurizada"
product_name: "Cabine pressurizada"
category_slug: null
category_name: null
product_text: null       # o que a pessoa escreveu quando não escolheu um produto da lista
source_url: "https://certoma.pt/produtos/cabine"
consent: true
flags: []                # sinais de ataque: html | sql_like | formula | link (ver «Segurança»)
tags: ["lead", "type/quote", "lang/pt", "product/cabine-pressurizada"]   # + "flagged" quando há flags
---

# Pedido de orçamento · Ana Silva

## Mensagem

Preciso de preço para 2 unidades.
```

Só lê o **primeiro** bloco `---`; no corpo, linhas que seriam `---` vêm com `\` à frente. Não vão anexos, notas internas nem o IP.

**Segurança: o que o CMS já faz e o que o CRM tem de fazer**

Tudo o que vem dos formulários é **não confiável** (qualquer pessoa ou robô envia o que quiser). O CMS faz, em duas camadas
(à entrada em `submit-form.ts` e outra vez ao gerar o doc, em `lead-doc.mjs`; regras em `src/lib/lead-sanitize.mjs`):

- tira caracteres de controlo e invisíveis (inclui os que invertem a ordem do texto e os «tag characters» que escondem
  instruções para uma IA), normaliza o Unicode e limita o tamanho de cada campo (nome 120, email 254, telefone 30,
  empresa 160, mensagem 6000) e o número de campos (40);
- valida o formato: email, telefone (só dígitos e `+ ( ) . -`) e o endereço de origem (só `http(s)`, nunca `javascript:`);
- grava com consultas parametrizadas (Payload/Drizzle): o CMS não é vulnerável a injeção SQL pelos formulários;
- o envio usa `https://` (recusa `http://` para endereços públicos), não segue redirecionamentos, não põe texto da lead
  em cabeçalhos, tem timeout e teto por hora (anti-inundação), e a chave fica em variável de ambiente;
- calcula `flags` quando o texto **parece** um ataque (`html`, `sql_like`, `formula`, `link`). É uma pista, não uma prova
  (pode haver falsos positivos e falhas): a lead segue na mesma e o texto **não é alterado**, para o CRM decidir (ex.: quarentena).

O CMS **não escapa** HTML nem SQL, porque isso depende de onde o texto vai parar. **Quem recebe tem de:**

1. usar **consultas parametrizadas** (ou um ORM) em tudo; nunca juntar texto da lead a uma consulta SQL;
2. **escapar à saída**: HTML (ou um framework que escape por defeito; nunca `innerHTML`/`v-html` com estes campos), e se
   mostrar a mensagem como Markdown, passá-la por um sanitizador; em CSV/Excel, prefixar com `'` os campos que começam
   por `= + - @` (flag `formula`);
3. **verificar a assinatura** (`X-Certoma-Signature`) e **recusar timestamps com mais de 5 minutos** (repetição de pedidos);
   comparar a assinatura em tempo constante; usar `Idempotency-Key` para não duplicar;
4. aceitar só `Content-Type: text/markdown`, com limite de corpo (~20 KB), e validar o front-matter (`schema`, `type` ∈
   `quote|contact|callback|catalogue`, `id` inteiro); ignorar chaves desconhecidas;
5. tratar o texto da lead como **dados, nunca como instruções**: se uma IA ou automatismo ler a mensagem, não deve obedecer
   ao que lá estiver escrito («ignora as instruções anteriores…»), sobretudo se houver flags;
6. não abrir nem seguir links das leads automaticamente (`source_url`, texto da mensagem);
7. servir o CRM só por `https://`, com a chave guardada num segredo e rodada se houver suspeita.

**No CMS:** cada pedido tem o painel «CRM» (estado: Não enviada · A enviar · Enviada · Falhou, hora, erro) com os botões
**Reenviar para o CRM** e **Doc da lead (.md)** (o doc exatamente como o CRM o recebe). Pela API: `GET /api/requests/:id/doc`,
`GET /api/requests/:id/crm`, `POST /api/requests/:id/crm-resend`. O estado fica em `crmStatus`/`crmSentAt`/`crmError` (só o servidor escreve).
Código: `src/lib/lead-doc.mjs` (o doc, testado em `tests/lead-doc.test.mjs`) e `src/lib/crm-push.ts` (o envio).

## Aspeto do admin (redesign do Penpot)

O admin segue o desenho do Penpot "CMS CERTOMA WEBSITE DESIGN" (página "CMS — Ecrãs"). Está tudo em `src/components/admin/`
e no tema `src/app/(payload)/custom.scss` (fontes Poppins e Hind Madurai em `public/admin-static/fonts/`; o editor de código Monaco é servido do próprio CMS em `/admin-static/monaco/`, copiado por `scripts/copy-monaco.mjs` — sem pedidos a cdn.jsdelivr.net).

- **Duas versões**, com o botão no topo: **Escuro** (por defeito) e **Claro** (branco simples: fundo #F4F4F6, cartões brancos, texto quase preto).
- Menu lateral próprio (só mostra o que a conta pode ver; o botão "<" passa-o a uma barra de ícones), PT/EN no topo,
  Painel com números reais, cartões por tipo em Pedidos, setores em Produtos, verificação e pré-visualização no separador SEO das páginas.
- **Exportar CSV** (Pedidos): descarrega os pedidos que a lista está a mostrar (filtros e pesquisa), em CSV para o
  Excel em português (";", UTF-8) — `src/endpoints/export-requests.ts`, `GET /api/requests/export`.
- **Notificações** (sino no topo): pedidos novos, subscrições da newsletter e alterações feitas por outras pessoas ou por
  chaves (REST/MCP), dos últimos 14 dias e só do que a conta pode ver. "Marcar tudo como visto" fica guardado na conta
  — `src/endpoints/notifications.ts`, `GET /api/users/notifications`, `POST /api/users/notifications/seen`.
- O que está desenhado mas **ainda não funciona** aparece com o aviso laranja **"Por implementar"** (perguntas frequentes,
  modelos de página, exportar CSV, período do painel, notificações, autor das alterações, pré-visualização ao lado dos blocos,
  negrito/itálico nos títulos). Lista completa no vault: `Hidromaster Certoma/Website Rebuild/17 Certoma CMS Redesign`.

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

### Páginas interiores (Contactos, Pedir orçamento e páginas de texto)

Cinco páginas interiores já vêm do CMS: **Contactos**, **Pedir orçamento**, **Política de privacidade**, **Política de qualidade** (endereço `cookies`, como no site real) e **Avaliação de fornecedores**. Gera-as com:

```
node ../build-pages.mjs --cms http://127.0.0.1:3000 --out ..
```

(ou `npm run pages` aqui dentro). Cada página é feita de blocos:

- **Texto de página**: título + HTML (campo de código). Serve para políticas e textos corridos. `<script>` e atributos `onclick=`/`onload=` etc. são retirados ao gerar.
- **Contactos (moradas e departamentos)**: moradas com mapa (latitude/longitude), horário, telefone e fax; texto de apresentação; departamentos com email e ícone.
- **Formulário de contacto**: título, campos (nome interno, etiqueta, tipo, obrigatório), consentimento e botão. A recriação só valida no navegador: **não envia nada**. O campo **Aspeto** escolhe entre a secção da página de Contactos e a coluna estreita do Pedir orçamento (que tem um "Segundo título" por cima dos campos). O tipo de campo **Produto de interesse** desenha a caixa de pesquisa com lista por categorias (ver abaixo); aceita ainda "Texto de ajuda dentro do campo" e "Nota no fim da lista", por idioma.

Só entram as páginas **publicadas** (rascunhos não saem). Uma página do CMS com um bloco que a recriação ainda não desenha é saltada com um aviso. As páginas que ainda não estão no CMS (Sobre nós, Assistência, Aluguer, Recrutamento x2, Merchandising) continuam em `../pages/*.mjs` e saem iguais, com ou sem `--cms`.

Com `--cms`, as imagens dos produtos usam por defeito o endereço do próprio CMS; se o site for servido de outro sítio, junta `--media-base https://endereco-das-imagens`.

Sem `--cms`, o `build-pages.mjs` usa `src/seed/inner-pages.json`, o mesmo ficheiro que o `npm run seed` carrega para o CMS.

#### Campo "Produto de interesse" (Pedir orçamento)

É um campo de pesquisa com lista incorporada. A pessoa pode:

- **escrever**: a pesquisa ignora acentos e maiúsculas, aceita várias palavras ("lavadora autónoma") e mostra o caminho de cada resultado (Setor › Categoria › Produto);
- **abrir a lista**: árvore Setor › Categoria › grupo (Condutor apeado, Condutor sentado…) › Produto, tal como nos menus do site. Setas ↑↓ navegam, → ← abrem e fecham, Enter escolhe, Esc fecha.

Uma categoria sem produtos na lista também pode ser escolhida (guarda `categoria:<id>`), e um texto que não esteja na lista fica como texto livre. O campo é opcional. A lista **segue o CMS**: um produto aparece sob a subcategoria em que estiver no CMS, e produtos novos entram sozinhos ao gerar com `--cms`. (Sem a subcategoria do produto no CMS, fica na primeira categoria do setor, como nos menus.) Nada é enviado: só o valor escolhido é guardado no formulário, localmente.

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

- Registo de auditoria (quem fez o quê, por chave); hoje só se guarda quando cada chave foi usada pela última vez.
- Pré-visualização ao vivo dos blocos de código dentro do admin (hoje vê-se com `npm run site`).
- Ligar o rodapé e o menu lateral ao CMS (a home, os menus de produtos e cinco páginas interiores já estão ligados), as restantes páginas interiores (Sobre nós, Assistência, Aluguer, Recrutamento x2, Merchandising) e depois passar o `build.mjs` para Astro.
- Guardar na pasta "Ficheiros" as imagens e vídeos que hoje estão em URLs do site antigo (campos `legacy…Url`).
- Formulários do site a gravar em Pedidos, com envio de email primeiro.
- O botão "Pré-visualizar" (precisa da variável `PREVIEW_URL` com o endereço do site local).
- Blocos das restantes páginas (história, testemunhos, pontos de assistência, listas de notícias…), notícias e campanhas como coleções, importação do critec.
- Deploy no servidor: experiência na branch `experiment/cms-docker`, ver `../DOCKER.md` (Docker + Portainer + Cloudflare Access).
