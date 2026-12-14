/** Tipos e estados dos pedidos (coleção "requests"), com as cores do redesign. */
export const REQUEST_TYPES = [
  { value: 'quote', label: 'Orçamento', long: 'Pedidos de orçamento', legend: 'Pedido de orçamento', tone: 'blue' },
  { value: 'contact', label: 'Contacto', long: 'Contactos', legend: 'Contacto', tone: 'orange' },
  { value: 'callback', label: 'Liguem-me', long: 'Liguem-me grátis', legend: 'Liguem-me grátis', tone: 'yellow' },
  { value: 'recruitment', label: 'Recrutamento', long: 'Recrutamento', legend: 'Recrutamento', tone: 'green' },
  { value: 'catalogue', label: 'Catálogo', long: 'Pedidos de catálogo', legend: 'Pedido de catálogo', tone: 'red' },
] as const

export type RequestTone = (typeof REQUEST_TYPES)[number]['tone']

export const typeMeta = (value?: string | null) => REQUEST_TYPES.find((t) => t.value === value)

export const STATUS: Record<string, { label: string; tone: 'new' | 'done' }> = {
  new: { label: 'novo', tone: 'new' },
  handled: { label: 'tratado', tone: 'done' },
}

/** "há 12 min", "há 3 h", "ontem", "08.12.2026" */
export function relTime(iso?: string | null, now = Date.now()): string {
  if (!iso) return ''
  const t = new Date(iso).getTime()
  const m = Math.round((now - t) / 60000)
  if (m < 1) return 'agora'
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} h`
  if (h < 48) return 'ontem'
  return fmtDate(iso)
}

export const fmtDate = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

/** Períodos do Painel (?periodo=). */
export const PERIODS = [
  { value: 'mes', label: 'Este mês', short: 'este mês' },
  { value: 'mes-anterior', label: 'Mês anterior', short: 'no mês anterior' },
  { value: '3m', label: 'Últimos 3 meses', short: 'nos últimos 3 meses' },
  { value: '6m', label: 'Últimos 6 meses', short: 'nos últimos 6 meses' },
  { value: '12m', label: 'Últimos 12 meses', short: 'nos últimos 12 meses' },
] as const
export type PeriodValue = (typeof PERIODS)[number]['value']

/** Início e fim do período, e o período anterior com o mesmo tamanho (para comparar). */
export function periodRange(v: string, now = new Date()) {
  const m = (add: number) => new Date(now.getFullYear(), now.getMonth() + add, 1)
  const months = v === '3m' ? 3 : v === '6m' ? 6 : v === '12m' ? 12 : 1
  let start: Date, end: Date
  if (v === 'mes-anterior') { start = m(-1); end = m(0) }
  else if (months === 1) { start = m(0); end = m(1) }
  else { start = m(-(months - 1)); end = m(1) }
  const prevStart = new Date(start.getFullYear(), start.getMonth() - months, 1)
  const meta = PERIODS.find((p) => p.value === v) ?? PERIODS[0]
  return { value: meta.value as string, label: meta.label as string, short: meta.short as string, start, end, prevStart, months }
}
