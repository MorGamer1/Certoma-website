/**
 * Tudo o que vem dos formulários do site é NÃO CONFIÁVEL (qualquer pessoa ou robô pode enviar o que quiser).
 * Código puro, testado em tests/lead-sanitize.test.mjs. Usado em dois sítios, para a defesa ser em camadas:
 *   1. à entrada (endpoints/submit-form.ts): o que fica gravado no CMS já vem limpo e dentro dos limites;
 *   2. ao gerar o doc para o CRM (lib/lead-doc.mjs): limpa outra vez (leads criadas no admin ou pela API) e
 *      calcula `flags` para o CRM pôr em quarentena o que parecer um ataque.
 *
 * Importante: isto NÃO escapa HTML nem SQL. Escapar depende de onde o texto vai parar (HTML, SQL, CSV, Markdown…)
 * e quem sabe isso é quem o usa: o CRM tem de usar consultas parametrizadas e escapar à saída. Aqui só se tira o que
 * nunca é legítimo num nome/telefone/mensagem (caracteres de controlo e invisíveis), limita-se o tamanho e valida-se
 * o formato do que tem formato (email, telefone, endereço).
 */

/** Tamanho máximo (em caracteres) de cada campo. */
export const MAX = { name: 120, email: 254, phone: 30, company: 160, productText: 200, message: 6000, sourceUrl: 300, key: 40 }

// controlo C0 (menos \n, tratado à parte), DEL, C1, hífen suave, marcas de direção/largura zero/isolamentos bidi
// (usados para trocar a ordem do texto e enganar quem lê), BOM, caracteres de especiais; e as "tag characters" U+E0000–E007F
// (invisíveis: servem para esconder instruções num texto lido por uma IA).
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]|[\u{E0000}-\u{E007F}]/gu

/**
 * Texto limpo: Unicode normalizado, sem caracteres invisíveis/de controlo, tamanho limitado, sem espaços nas pontas.
 * `multiline: false` (por defeito) junta tudo numa linha; `true` mantém quebras de linha (no máximo 2 seguidas).
 */
export function clean(value, { max = 5000, multiline = false } = {}) {
  if (value == null) return ''
  let s = String(value)
  if (typeof s.isWellFormed === 'function' && !s.isWellFormed()) s = s.toWellFormed()
  try { s = s.normalize('NFC') } catch { /* mantém */ }
  s = s.replace(/\r\n?|\u2028|\u2029|\u0085/g, '\n').replace(/\t/g, ' ').replace(INVISIBLE, '')
  s = multiline ? s.replace(/[ \u00A0]+\n/g, '\n').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ')
  s = s.trim()
  const chars = [...s]
  return chars.length > max ? chars.slice(0, max).join('').trim() : s
}

/** Email com ar de email: tamanho, sem espaços, um só "@", domínio com ponto. (A confirmação é sempre por quem usa.) */
export function validEmail(s) {
  const v = String(s ?? '')
  return v.length <= MAX.email && /^[^@\s<>(),;:"\\]+@[^@\s<>(),;:"\\]+\.[^@\s<>(),;:"\\]{2,}$/.test(v) && !/\.\./.test(v)
}

/** Telefone: só dígitos, espaços, + ( ) . - ; entre 6 e 20 dígitos. */
export function validPhone(s) {
  const v = String(s ?? '')
  if (!/^\+?[\d\s().-]{6,30}$/.test(v)) return false
  const digits = v.replace(/\D/g, '').length
  return digits >= 6 && digits <= 20
}

/** Endereço de origem: só http(s), sem utilizador:palavra-passe, no máximo 300 caracteres; senão vazio. */
export function safeUrl(value) {
  const s = clean(value, { max: MAX.sourceUrl })
  if (!s) return ''
  try {
    const u = new URL(s)
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password) return ''
    return u.toString().slice(0, MAX.sourceUrl)
  } catch {
    return ''
  }
}

const HTML = /<\s*\/?\s*[a-z!?][^>]*>|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|&#x?[0-9a-f]+;|%3c\s*script/i
const SQL = /['"`]\s*(or|and)\s+['"`\d(]|\bunion\b[\s\S]{0,30}\bselect\b|;\s*(drop|delete|insert|update|alter|truncate|exec)\b|\bxp_cmdshell\b|\b(sleep|benchmark|pg_sleep|waitfor\s+delay)\b\s*\(?\s*['"\d]|\/\*|--\s*$|\b(or|and)\s+1\s*=\s*1\b/im
const LINK = /(https?:\/\/|\bwww\.)/i
const FORMULA = /^[=+\-@]/

/**
 * Sinais de que o texto pode ser um ataque ao CRM. Só avisam (a lead segue, com os sinais no doc): quem decide é o CRM.
 *   html      parece HTML/script (risco: XSS se o CRM mostrar sem escapar)
 *   sql_like  parece SQL (risco: injeção SQL se o CRM juntar texto a consultas; a defesa real são consultas parametrizadas)
 *   formula   campo curto a começar por = + - @ (risco: fórmula ao abrir num CSV/Excel)
 *   link      endereço no nome ou na empresa (típico de spam)
 */
export function leadFlags({ name, email, company, productText, message } = {}) {
  const flags = []
  const all = [name, email, company, productText, message].map((x) => String(x ?? ''))
  if (all.some((t) => HTML.test(t))) flags.push('html')
  if (all.some((t) => SQL.test(t))) flags.push('sql_like')
  if ([name, email, company, productText].some((t) => FORMULA.test(String(t ?? '').trim())) || FORMULA.test(String(message ?? '').trim())) flags.push('formula')
  if ([name, company].some((t) => LINK.test(String(t ?? '')))) flags.push('link')
  return flags
}
