'use client'
/**
 * Formulário do bloco "Bloco de código" nas páginas.
 * Lê a lista de campos (JSON) do bloco escolhido em "Bloco" e desenha um campo por cada um;
 * o que o editor escreve fica guardado em "data" como { nomeDoCampo: valor }.
 */
import { useField, useFormFields } from '@payloadcms/ui'
import type { JSONFieldClientComponent } from 'payload'
import { useEffect, useState } from 'react'
import { parseFields } from '../lib/render-block.mjs'

type Option = { value: string; label: string }
type CBField = {
  name: string
  label: string
  type: string
  default?: unknown
  help?: string
  options?: Option[]
  fields?: CBField[]
}
type Values = Record<string, unknown>
type MediaDoc = { id: number | string; filename: string; alt?: string; mimeType?: string }

const box: React.CSSProperties = { border: '1px solid var(--theme-elevation-150)', borderRadius: 4, padding: 12, background: 'var(--theme-elevation-50)' }
const input: React.CSSProperties = {
  width: '100%', padding: '8px 10px', borderRadius: 4, border: '1px solid var(--theme-elevation-150)',
  background: 'var(--theme-input-bg, var(--theme-bg))', color: 'var(--theme-text)', font: 'inherit', boxSizing: 'border-box',
}
const smallBtn: React.CSSProperties = {
  padding: '4px 10px', borderRadius: 4, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-bg)',
  color: 'var(--theme-text)', cursor: 'pointer', font: 'inherit', fontSize: 13,
}

const defaultOf = (f: CBField): unknown => {
  if (f.default !== undefined) return f.default
  if (f.type === 'checkbox') return false
  if (f.type === 'select') return f.options?.[0]?.value ?? ''
  if (f.type === 'list') return []
  return ''
}

function FieldRow({ f, value, onChange, media }: { f: CBField; value: unknown; onChange: (v: unknown) => void; media: MediaDoc[] }) {
  const v = value === undefined || value === null ? defaultOf(f) : value
  const label = (
    <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>{f.label}</label>
  )
  const help = f.help ? <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{f.help}</div> : null

  if (f.type === 'checkbox') {
    return (
      <div style={{ marginBottom: 14 }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
          <input type="checkbox" checked={v === true || v === 'true'} onChange={(e) => onChange(e.target.checked)} /> {f.label}
        </label>
        {help}
      </div>
    )
  }
  if (f.type === 'textarea') {
    return (
      <div style={{ marginBottom: 14 }}>
        {label}
        <textarea style={{ ...input, minHeight: 90 }} value={String(v)} onChange={(e) => onChange(e.target.value)} />
        {help}
      </div>
    )
  }
  if (f.type === 'select') {
    return (
      <div style={{ marginBottom: 14 }}>
        {label}
        <select style={input} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {help}
      </div>
    )
  }
  if (f.type === 'image') {
    return (
      <div style={{ marginBottom: 14 }}>
        {label}
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={input} type="text" value={String(v)} placeholder="Endereço da imagem ou escolhe à direita" onChange={(e) => onChange(e.target.value)} />
          <select
            style={{ ...input, width: 220, flex: 'none' }}
            value=""
            onChange={(e) => e.target.value && onChange(`/api/media/file/${e.target.value}`)}
          >
            <option value="">Escolher de Ficheiros…</option>
            {media.filter((m) => (m.mimeType ?? '').startsWith('image/')).map((m) => <option key={m.id} value={m.filename}>{m.filename}</option>)}
          </select>
        </div>
        {String(v) && /^(https?:\/\/|\/api\/media\/)/.test(String(v)) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={String(v)} alt="" style={{ marginTop: 8, maxHeight: 90, borderRadius: 4 }} />
        ) : null}
        {help}
      </div>
    )
  }
  if (f.type === 'list') {
    const items = Array.isArray(v) ? (v as Values[]) : []
    const set = (next: Values[]) => onChange(next)
    return (
      <div style={{ marginBottom: 14 }}>
        {label}
        <div style={{ display: 'grid', gap: 8 }}>
          {items.map((item, i) => (
            <div key={i} style={box}>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>{f.label} {i + 1}</strong>
                <span style={{ display: 'flex', gap: 6 }}>
                  <button type="button" style={smallBtn} disabled={i === 0} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n) }}>↑</button>
                  <button type="button" style={smallBtn} disabled={i === items.length - 1} onClick={() => { const n = [...items]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set(n) }}>↓</button>
                  <button type="button" style={smallBtn} onClick={() => set(items.filter((_, k) => k !== i))}>Remover</button>
                </span>
              </div>
              {(f.fields ?? []).map((sub) => (
                <FieldRow key={sub.name} f={sub} value={item?.[sub.name]} media={media}
                  onChange={(nv) => set(items.map((it, k) => (k === i ? { ...it, [sub.name]: nv } : it)))} />
              ))}
            </div>
          ))}
          <div><button type="button" style={smallBtn} onClick={() => set([...items, {}])}>+ Adicionar {f.label.toLowerCase()}</button></div>
        </div>
        {help}
      </div>
    )
  }
  // text, link, number
  return (
    <div style={{ marginBottom: 14 }}>
      {label}
      <input
        style={input}
        type={f.type === 'number' ? 'number' : 'text'}
        value={String(v)}
        placeholder={f.type === 'link' ? '/noticias  ou  https://…' : undefined}
        onChange={(e) => onChange(f.type === 'number' ? e.target.value : e.target.value)}
      />
      {help}
    </div>
  )
}

export const CodeBlockData: JSONFieldClientComponent = ({ path }) => {
  const { value, setValue } = useField<Values | null>({ path })
  const blockPath = path.replace(/data$/, 'block')
  const selected = useFormFields(([fields]) => fields[blockPath]?.value) as unknown
  const blockId = selected && typeof selected === 'object' ? (selected as { id?: number | string }).id : (selected as number | string | undefined)

  const [fields, setFields] = useState<CBField[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [blockName, setBlockName] = useState('')
  const [loading, setLoading] = useState(false)
  const [media, setMedia] = useState<MediaDoc[]>([])

  useEffect(() => {
    if (!blockId) { setFields([]); setErrors([]); setBlockName(''); return }
    let alive = true
    setLoading(true)
    fetch(`/api/code-blocks/${blockId}?depth=0`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((doc: { name?: string; fields?: string }) => {
        if (!alive) return
        const parsed = parseFields(doc.fields ?? '')
        setFields(parsed.fields as CBField[])
        setErrors(parsed.errors)
        setBlockName(doc.name ?? '')
      })
      .catch(() => alive && setErrors(['Não consegui ler o bloco escolhido.']))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [blockId])

  useEffect(() => {
    let alive = true
    fetch('/api/media?limit=200&depth=0&sort=-createdAt', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((j: { docs?: MediaDoc[] }) => alive && setMedia(j.docs ?? []))
      .catch(() => undefined)
    return () => { alive = false }
  }, [])

  const values: Values = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const put = (name: string, v: unknown) => setValue({ ...values, [name]: v })

  return (
    <div className="field-type" style={{ marginBottom: 20 }}>
      <div style={{ fontWeight: 600, marginBottom: 8 }}>Conteúdo{blockName ? ` – ${blockName}` : ''}</div>
      {!blockId ? <div style={{ opacity: 0.7 }}>Escolhe primeiro o bloco, em cima.</div> : null}
      {loading ? <div style={{ opacity: 0.7 }}>A carregar os campos…</div> : null}
      {errors.length ? (
        <div style={{ ...box, borderColor: 'var(--theme-error-500)', color: 'var(--theme-error-500)' }}>
          Há um problema na lista de campos deste bloco (corrige-o em Blocos de código › Campos):
          <ul style={{ margin: '6px 0 0 18px' }}>{errors.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      ) : null}
      {!errors.length && blockId && !loading && fields.length === 0 ? <div style={{ opacity: 0.7 }}>Este bloco não tem campos para preencher.</div> : null}
      <div style={box}>
        {fields.length ? fields.map((f) => (
          <FieldRow key={f.name} f={f} value={values[f.name]} media={media} onChange={(v) => put(f.name, v)} />
        )) : null}
      </div>
    </div>
  )
}
