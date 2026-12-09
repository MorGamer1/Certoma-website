# Certoma no servidor (Docker + Portainer)

Põe o **CMS** e o **site** a correr no servidor de casa, para os abrires de qualquer browser (o PC do trabalho incluído),
sem instalar nada nem precisar de administrador.

> Branch `experiment/cms-docker`. A `experiment/cms` (a que funciona no PC de casa) não foi alterada.
> No PC continua tudo igual: `npm run dev`, `127.0.0.1`, SQLite em `cms/data/`.

## O que corre

| Container | O que é | Porta no servidor | Endereço sugerido |
|---|---|---|---|
| `certoma-cms` | Admin + API (Payload). Base de dados SQLite e ficheiros em volumes. | 30300 | opcional: `cms.navegamoreira.casa` |
| `certoma-site` | O site estático gerado a partir do CMS (nginx). **Refaz-se sozinho** uns segundos depois de gravares no admin. Também serve o admin em `/admin`. | 30390 | `certoma.navegamoreira.casa` |

**Usa o admin pelo endereço do site** (`https://certoma.navegamoreira.casa/admin`, ou `http://casa.local:30390/admin` em casa).
Assim o login vale também para o site, e com a página "Em breve" ligada continuas a ver o site verdadeiro.
O endereço próprio do CMS (porta 30300) continua a funcionar, mas aí o site não sabe que tens sessão.

Como funciona por dentro:

- **CMS**: ao arrancar, sincroniza a estrutura da base de dados (como o `npm run dev` faz), na 1.ª vez carrega o conteúdo
  inicial (o mesmo `npm run seed`) e cria o teu administrador. Depois arranca o servidor de produção em `0.0.0.0:3000`.
- **Site**: de 15 em 15 segundos pergunta ao CMS se algo mudou. Se mudou, corre `build.mjs` + `build-pages.mjs`
  (os mesmos do `npm run site` / `npm run pages`). Se a geração falhar, o site anterior continua no ar.
  - `/__build/status`: estado e registo da última geração
  - `/__build/rebuild`: gera já

## 1. Criar o stack no Portainer

Portainer › **Stacks › Add stack › Repository**:

- Repository URL: `https://github.com/MorGamer1/Certoma-website`
- Repository reference: `refs/heads/experiment/cms-docker`
- Compose path: `docker-compose.yml`
- Se o repositório for privado: liga **Authentication** e usa um *fine-grained token* do GitHub (só leitura, só este repositório).

**Environment variables:**

| Nome | Valor |
|---|---|
| `ADMIN_EMAIL` | o teu email (é o login do admin) |
| `ADMIN_PASSWORD` | uma palavra-passe a sério. **Obrigatória** na 1.ª vez; o CMS recusa arrancar sem ela ou com `certoma-local` |
| `PAYLOAD_SECRET` | opcional. Se faltar, é gerado e guardado no volume |

**Deploy the stack.** A 1.ª vez demora alguns minutos (instala as dependências e compila o Next.js).
Nos logs do `certoma-cms` deves ver `Seed concluído…` e `Pronto em http://0.0.0.0:3000/admin`.

Testa na rede de casa: `http://casa.local:30300/admin` e `http://casa.local:30390`.

> Os logs da 1.ª vez mostram o email e a palavra-passe do admin (é o seed que os escreve). Se não quiseres que fiquem lá,
> muda a palavra-passe no admin depois de entrares.

## 2. Abrir para fora com o Cloudflare Tunnel

Zero Trust › Networks › Tunnels › o teu túnel › **Public hostnames › Add**:

- `certoma.navegamoreira.casa` → `http://IP-do-servidor:30390` (site **e** admin em `/admin`: chega este)
- opcional: `cms.navegamoreira.casa` → `http://IP-do-servidor:30300`

(Se o `cloudflared` estiver num container na mesma rede Docker, podes usar `http://certoma-cms:3000` e `http://certoma-site:8080`.)

## 3. Trancar com o Cloudflare Access (não saltar)

O admin é público na internet assim que o túnel o publica, e o site é uma cópia de teste com o conteúdo da Certoma.
Zero Trust › Access › **Applications › Add › Self-hosted**:

- Domínios: os de cima
- Política: **Allow › Emails ›** o teu email (e de quem mais precisar)
- Login: **One-time PIN** (código por email, grátis)

Quando um dia o site ficar aberto ao público, mantém uma aplicação do Access só para o caminho `/admin`
(Domínio `certoma.navegamoreira.casa`, Path `admin`), para o admin continuar trancado.

No trabalho: abres o endereço, recebes o código por email, entras. O login do CMS fica como segunda fechadura.

## Página "Em breve" / manutenção

No admin: **Definições › Definições do site › Página "Em breve" / manutenção**.

- **Mostrar a página "Em breve" em vez do site**: ligado, quem abre o site vê só essa página (resposta 503, que o Google
  trata como "volta mais tarde"). Desligado, volta tudo ao normal. Demora até ~15 segundos a aplicar.
- Os textos (texto pequeno, título, mensagem, telefone, email, redes sociais) editam-se aí mesmo, por idioma.
- **As páginas do site não são geradas de novo** quando ligas ou desligas: ficam onde estão. O nginx só escolhe o que mostra.
  Mudar só os textos da página "Em breve" refaz só essa página.

**Ver o site verdadeiro com a página ligada** (os clientes continuam a ver "Em breve"):

1. **Com sessão no admin**: entra em `https://certoma.navegamoreira.casa/admin`. A partir daí, nesse browser, o site
   aparece normal. Ao sair do admin (Log out), voltas a ver a página "Em breve" como um cliente.
   Funciona para qualquer utilizador do CMS, administrador ou editor.
2. **Link secreto**, para mostrar a alguém sem conta no CMS: `https://certoma.navegamoreira.casa/__preview?key=A-CHAVE`
   uma vez nesse browser. Fica um cookie de 30 dias. Para voltar a ver como um visitante: `/__preview?off`.

A chave é a variável `PREVIEW_KEY` do stack (12+ letras, números, `-` ou `_`). Se ficar vazia, é gerada uma nova a cada
arranque do `certoma-site` e aparece nos logs dele.

Para ver só a página sem a ligar: `/manutencao.html`. No PC: `node build-maintenance.mjs` gera `manutencao.html` (com
`--cms http://127.0.0.1:3000` usa os textos do CMS).

## Páginas de categoria e pesquisa

- O container `certoma-site` gera também `/categorias/{setor}` (5) e `/categorias/{setor}/{subcategoria}` (29), com título,
  descrição, introdução e palavras de pesquisa vindos do CMS (Categorias › separador SEO e "Introdução da página").
- Pesquisa (lupa), em três estados:
  1. barra vazia: carrossel com os produtos de **Definições › Pesquisa** (até 8, pela ordem do admin);
  2. a escrever: as categorias que correspondem, numa lista por baixo da barra;
  3. Enter ou lupa: página de resultados com os produtos que contêm **tudo** o que se pesquisou (nome, categoria,
     marca, palavras de pesquisa e o texto da **Descrição** do produto). Números têm de ser iguais
     ("4.000 m²/h" = "4000 m2/h"). Se nenhum contiver tudo, mostra os que contêm tudo menos uma palavra.
     O endereço fica com `?pesquisa=…`, para partilhar.
- A **Descrição** de 64 produtos (3 por subcategoria) foi copiada do site atual. Só é preenchida quando está vazia,
  por isso o que for escrito no admin nunca é substituído. Os outros produtos ficam para a Tarefa 2.
- No topo de cada página de categoria há uma imagem larga com o caminho (Início › Setor › Subcategoria), o setor,
  o título (H1) e a introdução. Edita-se em **Categorias › (categoria) › Topo da página da categoria**:
  "Título da página (H1)" (vazio = usa o Nome; não muda o endereço), "Introdução da página" e "Imagem do topo"
  (ideal 1920 × 500 px; vazia = usa a imagem do setor).
- **Produto principal** (no mesmo sítio, só nas subcategorias): a imagem desse produto representa a subcategoria
  noutras páginas: os cartões "Mais em …" no fundo das subcategorias e os cartões no topo de cada setor.
  Vazio = usa o primeiro produto da subcategoria.
- Campos removidos do CMS: as tabelas deles são apagadas no arranque por `cms/scripts/sync-schema.ts`
  (lista `OBSOLETE_TABLES`). Sem isso, a sincronização fica parada à espera de confirmação e não aplica mais nada.
- A pesquisa do cabeçalho (lupa) procura em categorias e produtos: nome, marca, setor, subcategoria, grupo, filtro e as
  "Palavras de pesquisa" de cada produto e categoria. Ignora acentos, aceita singular/plural e uma letra trocada.
- `/produtos/{slug}` é, por agora, uma página provisória que reencaminha para o produto no site atual (até haver
  páginas de produto). Não é indexada.
- As páginas levam `noindex` enquanto o site for de testes. No lançamento, `INDEXABLE=1` no container `certoma-site` (vale para todas as páginas: inicial, interiores e categorias).
- Cada build termina com `check-seo.mjs`. Se houver um erro (título ou descrição repetidos, canonical em falta, mais de um H1, `lang` diferente de `pt-PT`), **nada é publicado** e o site anterior continua no ar; o motivo aparece em `/__build/status` e nos registos do `certoma-site`. Os avisos (título longo, página sem H1) só ficam no registo.
- **Endereço nos canonicals (fase de testes):** o stack usa `SITE_URL=https://certoma.navegamoreira.casa` por omissão, para o site de testes funcionar todo no endereço temporário (canonicals, og:url, imagens de partilha, breadcrumbs). ⚠ **No lançamento** muda para `SITE_URL=https://www.certoma.pt`; está na nota do vault "Dia de lançamento - Fazer antes de lançar". Com `INDEXABLE=1`, a verificação SEO não publica páginas com outro endereço que não www.certoma.pt.
- **sitemap.xml e robots.txt** são gerados em cada build (`build-seo-files.mjs`) a partir das páginas publicadas, com o endereço de `SITE_URL`. No site de testes o robots.txt bloqueia tudo (`Disallow: /`); com `INDEXABLE=1` passa a permitir o site e indica o sitemap. O sitemap deixa de fora as páginas provisórias de produto, a página "Em breve", a 404 e o formulário de orçamento.
- **Página 404:** `404.html` (gerada por `build-pages.mjs`), servida pelo nginx com o código 404 verdadeiro em qualquer endereço que não exista.
- **Redirecionamentos 301:** um endereço sem página (por exemplo, um link antigo do site da critec) passa pelo `site-builder`, que responde 301 para o destino ou 404. As regras vêm de três sítios, por esta ordem: CMS › Sistema › Redirecionamentos, `redirects.json` (regras de base) e automáticas pelo "ID no site antigo" dos produtos (`/produtos/{id}/…` e `/pedir-orcamento/{id}`). Uma página que exista ganha sempre a um redirecionamento. Para testar os 255 endereços do sitemap antigo: `node verify/check-old-urls.mjs <pasta do site>`.
- Título e descrição de cada página: campos **SEO** da página no CMS. Se estiverem vazios, usa-se a proposta em `seo.mjs` (`SEO_DEFAULTS`).
- **Catálogo:** `cms/src/seed/catalog.json` (150 produtos nas suas subcategorias). No arranque, o CMS volta a importá-lo
  **só quando o ficheiro muda** (guarda um código em `data/.catalog-hash`). A importação repõe os campos que o catálogo
  define (nome, textos SEO das categorias, subcategoria, grupo, filtro, palavras de pesquisa); descrições, imagens
  carregadas e destaques ficam como estão.

## Atualizar depois de mudar código

1. No PC de casa, trabalha na `experiment/cms` como sempre.
2. Quando quiseres no servidor, passa as alterações para esta branch (`git checkout experiment/cms-docker && git merge experiment/cms && git push`).
3. Portainer › Stacks › certoma › **Pull and redeploy** (liga "Re-pull image and redeploy"). O conteúdo fica: está nos volumes.

Mudaste campos de uma coleção? O arranque acompanha sozinho. **Exceção**: se a mudança apagar dados (remover um campo,
mudar o tipo), o arranque **não aplica nada** e avisa nos logs (`AVISO: a sincronização…`), para não perder conteúdo.
Nesse caso decide primeiro no PC de casa o que fazer com esses dados.

## Dados e cópias de segurança

Tudo o que fazes no admin vive em dois volumes: `certoma_cms-data` (base de dados) e `certoma_cms-media` (ficheiros).
Apagar o stack **não** apaga os volumes; apagar os volumes apaga o conteúdo.

Cópia rápida (no servidor):

```bash
docker run --rm -v certoma_cms-data:/d -v certoma_cms-media:/m -v "$PWD":/b alpine \
  tar czf /b/certoma-backup-$(date +%F).tar.gz -C / d m
```

Recomeçar do zero (perde tudo o que está no servidor): pára o stack, apaga os dois volumes, volta a fazer deploy.

## Limites (iguais aos do PC)

- Os formulários do site validam no browser mas não enviam nada.
- Sem email configurado: o "esqueci-me da palavra-passe" escreve o email nos logs do `certoma-cms`.
- Imagens e vídeos que ainda vêm de URLs do certoma.pt continuam a vir de lá.

## Ordem das categorias e dos produtos (arrastar)

A mesma ordem serve para o menu, as páginas de categoria, os cartões "Mais em …" e a pesquisa.

- **Setores:** em **Categorias**, arrasta pela pega à esquerda de cada linha (a lista tem de estar ordenada pela
  coluna da pega, que é a ordem por omissão).
- **Subcategorias de um setor:** abre o setor; na lista **Subcategorias (arrastar para ordenar)**, arrasta.
- **Produtos de uma subcategoria:** abre a subcategoria; na lista **Produtos (arrastar para ordenar)**, arrasta.
  Um produto novo entra no fim da sua subcategoria.
- O slider de setores da página inicial tem a sua própria lista (no bloco da página Início).
- A antiga "Ordem" em número foi convertida automaticamente no primeiro arranque (mesma ordem).

## Online / offline

Cada categoria e cada produto tem **Online (visível no site)** na barra lateral (e uma coluna na lista).
Desligado, deixa de aparecer no menu, nas páginas, nos cartões, na pesquisa e nos destaques, sem ser apagado;
o endereço dele passa a dar "não encontrado" até voltar a ficar online. Um setor ou subcategoria offline esconde
também o que está dentro. Para mudar vários de uma vez: seleciona-os na lista e usa **Editar**.

