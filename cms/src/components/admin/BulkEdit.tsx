'use client'
/**
 * Edição em massa com cartões. Substitui o botão "Editar" do Payload (o seletor "escolher campos" em lista).
 * Cada campo editável da coleção aparece já pronto num cartão; só se muda o que se tocar ("Sem alteração" é o normal).
 * Campos suportados: interruptores (checkbox), escolhas (select), números e relações simples ou múltiplas.
 * Texto e conteúdo traduzível ficam de fora (mudar 30 títulos de uma vez não faz sentido).
 *
 * Grava com PATCH na API (como o painel do Payload). Usa o idioma por defeito porque só se mudam campos que não
 * são traduzíveis, e assim a validação não falha por faltarem traduções (ex.: Nome em inglês).
 */
import { getTranslation } from '@payloadcms/translations'
import { toast, useConfig, useSelection, useTranslation } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

type AnyField = Record<string, any>
type Opt = { value: string | number; label: string }
type Spec = {
  name: string
  label: string
  kind: 'bool' | 'select' | 'number' | 'rel'
  options?: Opt[]
  relationTo?: string
  many?: boolean
  help?: string
}

const SKIP = new Set(['id', 'createdAt', 'updatedAt', '_status', 'createdBy', 'updatedBy', 'crmStatus', 'crmSentAt', 'crmError'])

function flatten(fields: AnyField[] = []): AnyField[] {
  const out: AnyField[] = []
  for (const f of fields) {
    if (f.type === 'row' || f.type === 'collapsible') out.push(...flatten(f.fields))
    else if (f.type === 'tabs') for (const t of f.tabs ?? []) { if (!t.name) out.push(...flatten(t.fields)) }
    else out.push(f)
  }
  return out
}

const ICON = {
  edit: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z',
}

export const BulkEdit: React.FC<{ collectionSlug?: string }> = ({ collectionSlug }) => {
  const { config } = useConfig()
  const { i18n } = useTranslation()
  const router = useRouter()
  const sel = useSelection()
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)

  const col: AnyField | undefined = (config.collections as AnyField[]).find((c) => c.slug === collectionSlug)
  const tr = (l: any, fb: string): string => {
    try { const x = l ? getTranslation(l, i18n) : ''; return typeof x === 'string' && x ? x : fb } catch { return fb }
  }

  const specs = useMemo<Spec[]>(() => {
    if (!col) return []
    const out: Spec[] = []
    for (const f of flatten(col.fields)) {
      if (!f.name || SKIP.has(f.name) || f.localized || f.admin?.hidden || f.admin?.disabled || f.admin?.readOnly || f.virtual) continue
      const label = tr(f.label, String(f.name))
      const help = typeof f.admin?.description === 'string' ? f.admin.description : undefined
      if (f.type === 'checkbox') out.push({ name: f.name, label, kind: 'bool', help })
      else if (f.type === 'select' && !f.hasMany) out.push({ name: f.name, label, kind: 'select', options: (f.options ?? []).map((o: any) => (typeof o === 'string' ? { value: o, label: o } : { value: o.value, label: tr(o.label, String(o.value)) })), help })
      else if (f.type === 'number' && !f.hasMany) out.push({ name: f.name, label, kind: 'number', help })
      else if (f.type === 'relationship' && typeof f.relationTo === 'string') out.push({ name: f.name, label, kind: 'rel', relationTo: f.relationTo, many: Boolean(f.hasMany), help })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [col])

  // Põe o botão "Editar" em cartões dentro da barra de seleção (o do Payload fica escondido por CSS)
  useEffect(() => {
    if (!specs.length) return
    const find = () => {
      // o Payload desenha a barra em dois sítios (um fica escondido): usa-se a que se vê
      const actions = Array.from(document.querySelectorAll<HTMLElement>('.list-selection__actions')).find((a) => a.querySelector('.edit-many__toggle') && a.getClientRects().length > 0)
      if (!actions) { setHost(null); return }
      let h = actions.querySelector<HTMLElement>('[data-c-bulk]')
      if (!h) {
        h = document.createElement('span')
        h.setAttribute('data-c-bulk', '')
        h.style.display = 'contents'
        actions.prepend(h)
      }
      setHost((cur) => (cur === h ? cur : h))
    }
    find()
    // a barra de seleção aparece/desaparece fora do React deste componente: acompanha-se o DOM
    const mo = new MutationObserver(find)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [specs])

  useEffect(() => { if (sel.count === 0) setOpen(false) }, [sel.count])

  if (!specs.length || !host || sel.count === 0) return null
  return (
    <>
      {createPortal(
        <button type="button" className="c-bulk-open" onClick={() => setOpen(true)}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ICON.edit} /></svg>
          Editar
        </button>,
        host,
      )}
      {open && (
        <BulkModal
          specs={specs}
          slug={collectionSlug as string}
          title={tr(col?.labels?.plural, collectionSlug as string)}
          sel={sel}
          api={config.routes.api}
          locale={(config.localization as any)?.defaultLocale ?? 'pt'}
          collections={config.collections as AnyField[]}
          onClose={() => setOpen(false)}
          onDone={() => { setOpen(false); if (sel.selectAll !== 'none') sel.toggleAll(); router.refresh() }}
          tr={tr}
        />
      )}
    </>
  )
}

type Val = boolean | string | number | (string | number)[] | null

const BulkModal: React.FC<{
  specs: Spec[]; slug: string; title: string; sel: ReturnType<typeof useSelection>; api: string; locale: string
  collections: AnyField[]; onClose: () => void; onDone: () => void; tr: (l: any, fb: string) => string
}> = ({ specs, slug, title, sel, api, locale, collections, onClose, onDone, tr }) => {
  const [vals, setVals] = useState<Record<string, Val>>({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const changed = specs.filter((s) => s.name in vals)
  const set = (n: string, v: Val) => setVals((o) => ({ ...o, [n]: v }))
  const reset = (n: string) => setVals((o) => { const c = { ...o }; delete c[n]; return c })

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose() }
    document.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [busy, onClose])

  const save = async () => {
    setBusy(true)
    setErr('')
    try {
      const where = sel.selectAll === 'allAvailable'
        ? sel.getQueryParams().replace(/^\?/, '')
        : sel.selectedIDs.map((id, i) => `where[id][in][${i}]=${encodeURIComponent(String(id))}`).join('&')
      const body: Record<string, Val> = {}
      for (const s of changed) body[s.name] = vals[s.name]
      const r = await fetch(`${api}/${slug}?${where}&depth=0&locale=${locale}`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || (j.errors && j.errors.length)) {
        const first = j.errors?.[0]?.message || j.errors?.[0]?.errors?.[0]?.message || (r.status === 403 ? 'Sem permissão para editar.' : 'Não foi possível gravar.')
        throw new Error(first)
      }
      toast.success(`Atualizado${sel.count === 1 ? '' : 's'} ${sel.count} ${sel.count === 1 ? 'registo' : 'registos'} com sucesso.`)
      onDone()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  return createPortal(
    <div className="c-bulk" role="dialog" aria-modal="true" aria-label={`Editar ${title}`}>
      <div className="c-bulk__scrim" onClick={() => !busy && onClose()} />
      <div className="c-bulk__panel">
        <header className="c-bulk__head">
          <div>
            <h2>Editar {sel.count} {sel.count === 1 ? 'registo' : 'registos'}</h2>
            <p>Toque no que quer mudar. O que ficar em «Manter» não é mexido.</p>
          </div>
          <button type="button" className="c-bulk__x" onClick={onClose} aria-label="Fechar" disabled={busy} />
        </header>
        <div className="c-bulk__body">
          {specs.map((s) => (
            <Card key={s.name} s={s} on={s.name in vals} v={vals[s.name]} set={(v) => set(s.name, v)} reset={() => reset(s.name)} api={api} collections={collections} tr={tr} locale={locale} />
          ))}
        </div>
        <footer className="c-bulk__foot">
          <span className={'c-bulk__count' + (changed.length ? ' is-on' : '')}>
            {changed.length ? `${changed.length} ${changed.length === 1 ? 'campo vai mudar' : 'campos vão mudar'}` : 'Nada para mudar ainda'}
          </span>
          {err && <span className="c-bulk__err" role="alert">{err}</span>}
          <button type="button" className="c-bulk__cancel" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="button" className="c-bulk__save" onClick={save} disabled={busy || !changed.length}>{busy ? 'A gravar…' : 'Guardar alterações'}</button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}

const Card: React.FC<{ s: Spec; on: boolean; v: Val | undefined; set: (v: Val) => void; reset: () => void; api: string; collections: AnyField[]; tr: (l: any, fb: string) => string; locale: string }> = ({ s, on, v, set, reset, api, collections, tr, locale }) => (
  <section className={'c-bulk__card' + (on ? ' is-on' : '')}>
    <div className="c-bulk__cardhead">
      <h3>{s.label}</h3>
      {on ? <button type="button" className="c-bulk__undo" onClick={reset}>Repor</button> : <span className="c-bulk__keep">Sem alteração</span>}
    </div>
    {s.help && <p className="c-bulk__help">{s.help.length > 140 ? s.help.slice(0, 137) + '…' : s.help}</p>}
    {s.kind === 'bool' && (
      <div className="c-bulk__seg" role="group" aria-label={s.label}>
        <button type="button" className={!on ? 'is-sel' : ''} onClick={reset}>Manter</button>
        <button type="button" className={on && v === true ? 'is-sel is-yes' : ''} onClick={() => set(true)}>Ligado</button>
        <button type="button" className={on && v === false ? 'is-sel is-no' : ''} onClick={() => set(false)}>Desligado</button>
      </div>
    )}
    {s.kind === 'select' && (
      <div className="c-bulk__chips">
        <button type="button" className={!on ? 'is-sel' : ''} onClick={reset}>Manter</button>
        {s.options?.map((o) => (
          <button type="button" key={String(o.value)} className={on && v === o.value ? 'is-sel is-yes' : ''} onClick={() => set(o.value)}>{o.label}</button>
        ))}
      </div>
    )}
    {s.kind === 'number' && (
      <input className="c-bulk__num" type="number" inputMode="decimal" placeholder="Sem alteração" value={on && v !== null ? String(v) : ''} onChange={(e) => (e.target.value === '' ? reset() : set(Number(e.target.value)))} />
    )}
    {s.kind === 'rel' && <RelPicker s={s} on={on} v={v} set={set} reset={reset} api={api} collections={collections} tr={tr} locale={locale} />}
  </section>
)

const RelPicker: React.FC<{ s: Spec; on: boolean; v: Val | undefined; set: (v: Val) => void; reset: () => void; api: string; collections: AnyField[]; tr: (l: any, fb: string) => string; locale: string }> = ({ s, on, v, set, reset, api, collections, locale }) => {
  const [opts, setOpts] = useState<Opt[] | null>(null)
  const [q, setQ] = useState('')
  const rel = collections.find((c) => c.slug === s.relationTo)
  const titleKey = rel?.admin?.useAsTitle || 'id'
  useEffect(() => {
    let live = true
    fetch(`${api}/${s.relationTo}?limit=300&depth=0&locale=${locale}&sort=${titleKey === 'id' ? 'id' : titleKey}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => { if (live) setOpts((j.docs ?? []).map((d: any) => ({ value: d.id, label: String(d[titleKey] ?? d.id) }))) })
      .catch(() => live && setOpts([]))
    return () => { live = false }
  }, [api, s.relationTo, titleKey, locale])

  const list = (opts ?? []).filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()))
  const picked = s.many ? ((on ? v : []) as (string | number)[]) : []
  const toggle = (id: string | number) => set(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])
  return (
    <div>
      {opts === null && <p className="c-bulk__help">A carregar opções…</p>}
      {opts && opts.length > 10 && <input className="c-bulk__find" type="search" placeholder="Procurar…" value={q} onChange={(e) => setQ(e.target.value)} />}
      <div className="c-bulk__chips">
        <button type="button" className={!on ? 'is-sel' : ''} onClick={reset}>Manter</button>
        {s.many
          ? <button type="button" className={on && picked.length === 0 ? 'is-sel is-no' : ''} onClick={() => set([])}>Limpar tudo</button>
          : <button type="button" className={on && v === null ? 'is-sel is-no' : ''} onClick={() => set(null)}>Nenhum</button>}
        {list.map((o) => (
          <button type="button" key={String(o.value)} className={(s.many ? picked.includes(o.value) : on && v === o.value) ? 'is-sel is-yes' : ''} onClick={() => (s.many ? toggle(o.value) : set(o.value))}>{o.label}</button>
        ))}
      </div>
      {s.many && on && <p className="c-bulk__help">Atenção: a lista escolhida substitui a que cada registo tem agora.</p>}
    </div>
  )
}
