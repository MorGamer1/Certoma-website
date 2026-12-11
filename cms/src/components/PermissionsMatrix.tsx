'use client'
/**
 * Tabela "o que pode fazer" por tipo de conteúdo: Ver · Criar · Editar · Apagar · Publicar.
 * Usada em dois sítios (a mesma tabela, o mesmo formato guardado):
 *   mode="account"  → Utilizadores › campo "permissions" (só para Editores);
 *   mode="limits"   → Chaves de acesso › campo "limits" (o que a chave alcança; nunca mais do que a conta).
 * As regras (ligar uma ação liga "Ver", "Publicar" só onde há rascunhos…) vêm de lib/permissions.ts, as mesmas do servidor.
 */
import { useField, useFormFields } from '@payloadcms/ui'
import type { JSONFieldClientComponent } from 'payload'
import { useEffect, useMemo, useState } from 'react'
import {
  ACTIONS, ACTION_LABELS, GROUPS, LEGACY_EDITOR, MATRIX_NOTES, PRESET_LABELS, RESOURCES, matrixFor, normalizeGrant, presetHelp, presetMatrix,
  sanitizeMatrix, type Action, type Matrix, type PresetId, type Resource,
} from '../lib/permissions'

const line = '1px solid var(--theme-elevation-150)'
const btn: React.CSSProperties = {
  padding: '5px 12px', borderRadius: 4, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-bg)',
  color: 'var(--theme-text)', cursor: 'pointer', font: 'inherit', fontSize: 13,
}
const th: React.CSSProperties = { padding: '8px 10px', textAlign: 'center', fontWeight: 600, fontSize: 13, borderBottom: line, whiteSpace: 'nowrap' }
const td: React.CSSProperties = { padding: '7px 10px', textAlign: 'center', borderBottom: line }
const PRESETS: PresetId[] = ['none', 'readOnly', 'draftEditor', 'editor', 'full']

type Props = { mode?: 'account' | 'limits'; readOnly?: boolean }

export const PermissionsMatrix: JSONFieldClientComponent = (props) => {
  const { path } = props
  const { mode = 'account', readOnly = false } = props as unknown as Props
  const { value, setValue } = useField<Matrix | null>({ path })
  const accountId = useFormFields(([fields]) => (mode === 'limits' ? (fields?.account?.value as string | number | { id: string | number } | null | undefined) : undefined))
  const [accountMatrix, setAccountMatrix] = useState<Matrix | null>(null)
  const [accountName, setAccountName] = useState('')

  // Nas chaves: vai buscar o que a conta escolhida pode, para avisar quando a chave pede mais do que a conta tem.
  useEffect(() => {
    if (mode !== 'limits') return
    const id = accountId && typeof accountId === 'object' ? accountId.id : accountId
    if (!id) { setAccountMatrix(null); setAccountName(''); return }
    let live = true
    fetch(`/api/users/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => { if (live && u) { setAccountMatrix(matrixFor(u)); setAccountName(u.name || u.email || '') } })
      .catch(() => {})
    return () => { live = false }
  }, [mode, accountId])

  const isLegacy = mode === 'account' && (value === null || value === undefined)
  const current: Matrix = useMemo(() => sanitizeMatrix(isLegacy ? LEGACY_EDITOR : value), [value, isLegacy])
  const set = (m: Matrix) => { if (!readOnly) setValue(m) }

  const toggle = (r: Resource, a: Action) => {
    const g = { ...current[r.slug] }
    g[a] = !g[a]
    if (a === 'read' && !g.read) for (const x of r.actions) g[x] = false
    if (a !== 'read' && g[a]) g.read = true
    set({ ...current, [r.slug]: normalizeGrant(r, g) })
  }
  const setRow = (r: Resource, on: boolean) => set({ ...current, [r.slug]: normalizeGrant(r, Object.fromEntries(r.actions.map((a) => [a, on]))) })

  const title = mode === 'limits' ? 'O que esta chave alcança' : 'O que esta conta pode fazer'

  return (
    <div style={{ marginBottom: 24 }}>
      <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>{title}</label>
      {mode === 'limits' ? (
        <p style={{ margin: '0 0 10px', fontSize: 13, opacity: 0.8 }}>
          Começa sem nada: liga só o que a chave precisa. A chave nunca faz mais do que a conta{accountName ? ` (${accountName})` : ''}; um <strong>!</strong> avisa quando pedes mais do que a conta tem.
        </p>
      ) : (
        <p style={{ margin: '0 0 10px', fontSize: 13, opacity: 0.8 }}>
          Só se aplica a Editores. Sem “Publicar”, a pessoa grava rascunhos e um administrador publica.
        </p>
      )}

      {isLegacy ? (
        <p style={{ margin: '0 0 10px', padding: '8px 10px', fontSize: 13, background: 'var(--theme-elevation-100)', borderRadius: 4 }}>
          Esta conta ainda não tem uma tabela guardada: aplica-se o comportamento antigo de Editor (tudo, menos Definições do site e Rodapé). Muda qualquer opção e grava para a tornar explícita.
        </p>
      ) : null}

      {!readOnly ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 13, opacity: 0.8 }}>Começar de:</span>
          {PRESETS.map((id) => (
            <button key={id} type="button" style={btn} title={presetHelp(id)} onClick={() => set(presetMatrix(id))}>{PRESET_LABELS[id]}</button>
          ))}
        </div>
      ) : null}

      <div style={{ overflowX: 'auto', border: line, borderRadius: 6 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: 'var(--theme-elevation-50)' }}>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: 'left' }}>Conteúdo</th>
              {ACTIONS.map((a) => <th key={a} style={th}>{ACTION_LABELS[a]}</th>)}
              {!readOnly ? <th style={th} /> : null}
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((group) => (
              <GroupRows key={group} group={group} current={current} accountMatrix={mode === 'limits' ? accountMatrix : null} readOnly={readOnly} toggle={toggle} setRow={setRow} />
            ))}
          </tbody>
        </table>
      </div>
      <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12, opacity: 0.7 }}>
        {MATRIX_NOTES.map((n) => <li key={n}>{n}</li>)}
      </ul>
    </div>
  )
}

function GroupRows({ group, current, accountMatrix, readOnly, toggle, setRow }: {
  group: string; current: Matrix; accountMatrix: Matrix | null; readOnly: boolean
  toggle: (r: Resource, a: Action) => void; setRow: (r: Resource, on: boolean) => void
}) {
  return (
    <>
      <tr>
        <td colSpan={ACTIONS.length + (readOnly ? 1 : 2)} style={{ padding: '8px 10px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, background: 'var(--theme-elevation-100)', borderBottom: line }}>
          {group}
        </td>
      </tr>
      {RESOURCES.filter((r) => r.group === group).map((r) => {
        const g = current[r.slug] ?? {}
        return (
          <tr key={r.slug}>
            <td style={{ ...td, textAlign: 'left' }}>
              <div style={{ fontWeight: 600 }}>
                {r.label}
                {r.personal ? <span title="Contém dados pessoais" style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, padding: '1px 6px', borderRadius: 10, background: 'var(--theme-warning-100, #fff3cd)', color: 'var(--theme-warning-800, #664d03)' }}>dados pessoais</span> : null}
              </div>
              {r.hint ? <div style={{ fontSize: 12, opacity: 0.65 }}>{r.hint}</div> : null}
            </td>
            {ACTIONS.map((a) => {
              if (!r.actions.includes(a)) return <td key={a} style={{ ...td, opacity: 0.3 }}>–</td>
              const over = accountMatrix !== null && g[a] === true && accountMatrix[r.slug]?.[a] !== true
              return (
                <td key={a} style={td}>
                  <input
                    type="checkbox"
                    checked={g[a] === true}
                    disabled={readOnly}
                    onChange={() => toggle(r, a)}
                    aria-label={`${r.label}: ${ACTION_LABELS[a]}`}
                    style={{ width: 18, height: 18, cursor: readOnly ? 'default' : 'pointer' }}
                  />
                  {over ? <span title="A conta não permite isto, por isso a chave também não." style={{ marginLeft: 4, color: 'var(--theme-error-500, #c00)', fontWeight: 700 }}>!</span> : null}
                </td>
              )
            })}
            {!readOnly ? (
              <td style={{ ...td, whiteSpace: 'nowrap' }}>
                <button type="button" style={{ ...btn, padding: '2px 8px', fontSize: 12 }} onClick={() => setRow(r, true)}>Tudo</button>{' '}
                <button type="button" style={{ ...btn, padding: '2px 8px', fontSize: 12 }} onClick={() => setRow(r, false)}>Nada</button>
              </td>
            ) : null}
          </tr>
        )
      })}
    </>
  )
}
