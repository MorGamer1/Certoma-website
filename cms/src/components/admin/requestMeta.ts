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
