/**
 * Cabeçalho SEO partilhado por todas as páginas geradas (página inicial, páginas interiores, categorias, produtos).
 *
 * Uma só função escreve o que vai no <head> para o Google e as redes sociais: título, descrição, robots, canonical,
 * Open Graph, Twitter e JSON-LD. Assim todas as páginas seguem as mesmas regras e uma correção muda o site inteiro.
 *
 * Ordem de prioridade do título e da descrição:
 *   1. campos "SEO" da página no CMS (o que se escreve no admin ganha sempre);
 *   2. SEO_DEFAULTS abaixo (propostas para as páginas que já existem, enquanto o CMS estiver vazio);
 *   3. "{nome da página} | Certoma" e nenhuma descrição.
 *
 * Indexação: por omissão todas as páginas levam "noindex,nofollow" (site de testes). No lançamento, os builders
 * recebem --indexable (no Docker: INDEXABLE=1 no stack) e passam a "index,follow".
 */
import { e } from './layout.mjs'

/** Endereço de produção (www, decidido a 2026-12-07). Só ele pode aparecer em páginas indexáveis. */
export const PRODUCTION_URL = 'https://www.certoma.pt'
/**
 * Endereço usado nos canonicals, og:url, imagens de partilha (e, no passo 2, no sitemap e robots.txt).
 * Fase de testes: o stack Docker define SITE_URL=https://certoma.navegamoreira.casa, para o site funcionar todo
 * no endereço temporário. ⚠ No lançamento: SITE_URL=https://www.certoma.pt (nota do vault "Dia de lançamento").
 * Sem a variável (builds no PC), usa-se o de produção. check-seo.mjs impede publicar páginas indexáveis
 * com outro endereço que não o de produção.
 */
export const SITE_URL = (process.env.SITE_URL || PRODUCTION_URL).replace(/\/+$/, '')
export const SITE_NAME = 'Certoma'

/**
 * Títulos e descrições propostos para as páginas que já existem [A VALIDAR pela Certoma, 2026-12-09].
 * Só factos que o site atual já afirma. Títulos até 60 caracteres, descrições até ~160.
 * Chave = slug da página no CMS ou em pages/*.mjs ("inicio" = página inicial).
 */
export const SEO_DEFAULTS = {
  inicio: {
    title: 'Equipamentos de Limpeza Urbana e Industrial | Certoma',
    description: 'Varredoras, lavadoras e equipamentos para saneamento, espaços verdes e limpeza de praias. Venda, aluguer e assistência técnica desde 1986.',
  },
  'sobre-nos': {
    title: 'Sobre Nós: 40 Anos de Equipamentos de Limpeza | Certoma',
    description: 'Desde 1986 a fornecer equipamentos de limpeza urbana e industrial. Conheça a história, a certificação ISO 9001 e as marcas que a Certoma representa.',
  },
  contactos: {
    title: 'Contactos e Localização | Certoma',
    description: 'Telefone, email e moradas da Certoma, com sede em Mealhada. Fale com a equipa comercial, de assistência técnica ou dos serviços administrativos.',
  },
  'perguntas-frequentes': {
    title: 'Perguntas Frequentes | Certoma',
    description: 'Respostas às dúvidas mais comuns sobre a Certoma: orçamentos, aluguer de equipamentos (renting), assistência técnica, peças e recrutamento.', // [A VALIDAR]
  },
  'pedir-orcamento': {
    title: 'Pedir Orçamento ou Demonstração | Certoma',
    description: 'Peça orçamento ou uma demonstração de varredoras, lavadoras e outros equipamentos de limpeza. Indique o produto e a equipa comercial responde.',
  },
  'politica-de-privacidade': {
    title: 'Política de Privacidade | Certoma',
    description: 'Saiba como a Certoma trata e protege os dados pessoais recolhidos neste site e nos formulários de contacto, e como exercer os seus direitos.',
  },
  cookies: {
    title: 'Política de Qualidade | Certoma',
    description: 'Conheça a política de qualidade da Certoma, empresa certificada ISO 9001, e o compromisso com clientes, colaboradores e fornecedores.',
  },
  'avaliacao-de-fornecedores': {
    title: 'Avaliação de Fornecedores | Certoma',
    description: 'Como a Certoma seleciona e avalia os fornecedores de produtos e serviços, no âmbito do seu sistema de gestão da qualidade.',
  },
  'assistencia-e-manutencao': {
    title: 'Assistência e Manutenção de Equipamentos | Certoma',
    description: 'Assistência técnica e manutenção de equipamentos de limpeza: equipa especializada, peças originais em stock e pontos de assistência da Certoma.',
  },
  'aluguer-operacional': {
    title: 'Aluguer Operacional de Equipamentos de Limpeza | Certoma',
    description: 'Aluguer operacional de varredoras e equipamentos de limpeza urbana e industrial. Conheça as vantagens e peça uma proposta à Certoma.',
  },
  merchandising: {
    title: 'Merchandising | Certoma',
    description: 'Conheça os artigos de merchandising da Certoma, empresa de equipamentos de limpeza urbana e industrial desde 1986.',
  },
  recrutamento: {
    title: 'Recrutamento: Trabalhe Connosco | Certoma',
    description: 'Trabalhe na Certoma: veja as ofertas de emprego disponíveis ou envie a sua candidatura espontânea para a nossa equipa.',
  },
  'recrutamento/0': {
    title: 'Candidatura Espontânea | Certoma',
    description: 'Envie a sua candidatura espontânea à Certoma e junte-se a uma equipa com 40 anos de experiência em equipamentos de limpeza.',
  },
}

/** Endereço canónico absoluto a partir do caminho no site ("" = página inicial, "contactos", "categorias/x"). */
export const canonicalUrl = (path = '') => `${SITE_URL}/${String(path).replace(/^\/+/, '').replace(/(^|\/)index$/, '')}`

/** Imagem de partilha: aceita um URL ou um ficheiro do CMS ({ url }); devolve sempre um endereço absoluto. */
export function absoluteImage(img) {
  const u = img && typeof img === 'object' ? img.url : img
  if (!u) return ''
  return /^https?:\/\//.test(u) ? u : SITE_URL + '/' + String(u).replace(/^\/+/, '')
}

/** Título e descrição finais de uma página: CMS → SEO_DEFAULTS → "{nome} | Certoma". */
export function resolveSeo({ slug, name, seo } = {}) {
  const d = SEO_DEFAULTS[slug] || {}
  const title = (seo?.title || '').trim() || d.title || `${name} | ${SITE_NAME}`
  const description = (seo?.description || '').trim() || d.description || ''
  return { title, description, image: seo?.image || d.image || '' }
}

/**
 * As linhas do <head> com título, descrição, robots, canonical, Open Graph, Twitter e JSON-LD.
 * O <html lang="pt-PT"> e as folhas de estilo ficam no builder de cada página.
 *
 * @param {object} o
 * @param {string} o.title        título final (usar resolveSeo)
 * @param {string} [o.description]
 * @param {string} o.path         caminho no site, sem "/" inicial ("" = página inicial)
 * @param {string|object} [o.image] imagem de partilha (URL ou ficheiro do CMS)
 * @param {string} [o.type]       og:type ("website"; "product" nas páginas de produto)
 * @param {boolean} [o.indexable] true só no lançamento
 * @param {object[]} [o.jsonLd]   objetos schema.org (cada um num <script type="application/ld+json">)
 * @param {boolean} [o.canonical] false só em páginas sem endereço próprio (404): sem canonical nem og:url
 */
export function seoHead({ title, description = '', path = '', image = '', type = 'website', indexable = false, jsonLd = [], canonical = true }) {
  const url = canonicalUrl(path)
  const img = absoluteImage(image)
  const lines = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${e(title)}</title>`,
    description ? `<meta name="description" content="${e(description)}">` : '',
    `<meta name="robots" content="${indexable ? 'index,follow' : 'noindex,nofollow'}">`,
    canonical ? `<link rel="canonical" href="${url}">` : '',
    `<meta property="og:type" content="${e(type)}">`,
    '<meta property="og:locale" content="pt_PT">',
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${e(title)}">`,
    description ? `<meta property="og:description" content="${e(description)}">` : '',
    canonical ? `<meta property="og:url" content="${url}">` : '',
    img ? `<meta property="og:image" content="${e(img)}">` : '',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${e(title)}">`,
    description ? `<meta name="twitter:description" content="${e(description)}">` : '',
    ...jsonLd.filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`),
  ]
  return lines.filter(Boolean).join('\n')
}
