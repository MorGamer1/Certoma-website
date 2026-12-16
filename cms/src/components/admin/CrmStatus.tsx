'use client'
/** Painel «CRM» de cada pedido: estado do envio automático, doc da lead e botão «Reenviar para o CRM». */
import { useConfig, useDocumentInfo } from '@payloadcms/ui'
import React from 'react'

type State = { status: 'off' | 'pending' | 'sent' | 'failed'; sentAt: string | null; error: string | null; configured: boolean; eligible: boolean }

const TONE = { off: 'orange', pending: 'orange', sent: 'green', failed: 'red' } as const
const WHEN = new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export const CrmStatus: React.FC = () => {
  const { id } = useDocumentInfo()
  const { config } = useConfig()
  const api = `${config.routes.api}/requests/${id}`
  const [s, setS] = React.useState<State | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [msg, setMsg] = React.useState('')

  const load = React.useCallback(async () => {
    try {
      const r = await fetch(`${api}/crm`, { credentials: 'include' })
      if (r.ok) setS((await r.json()) as State)
    } catch {
      /* sem rede: o painel fica como está */
    }
  }, [api])
  React.useEffect(() => {
    void load()
    // a lead acabou de chegar: enquanto está "a enviar" volta a ver ao fim de uns segundos
    const t = setInterval(() => void load(), 8000)
    return () => clearInterval(t)
  }, [load])

  const resend = async () => {
    setBusy(true)
    setMsg('')
    try {
      const r = await fetch(`${api}/crm-resend`, { method: 'POST', credentials: 'include' })
      const j = (await r.json().catch(() => ({}))) as { status?: string; error?: string }
      if (!r.ok) setMsg(j.error || 'Não foi possível reenviar.')
      else if (j.status === 'sent') setMsg('Enviada.')
      else setMsg(j.error || 'Não foi enviada.')
    } catch {
      setMsg('Sem ligação ao servidor.')
    }
    await load()
    setBusy(false)
  }

  if (!s) return null
  const label = { off: 'Não enviada', pending: 'A enviar…', sent: 'Enviada', failed: 'Falhou' }[s.status]
  const tone = TONE[s.status]
  return (
    <div className="c-crm">
      <div className="c-crm__head">
        <span className="c-crm__label">CRM</span>
        <span className={`c-crm__state c-crm__state--${tone}`}>
          <i className={`c-dot c-bg--${tone}`} /> {label}
        </span>
      </div>
      {s.status === 'sent' && s.sentAt ? <small>Enviada em {WHEN.format(new Date(s.sentAt))}</small> : null}
      {s.error ? <small className="c-crm__err">{s.error}</small> : null}
      {!s.eligible ? <small>As candidaturas não vão para o CRM.</small> : null}
      {msg ? <small role="status">{msg}</small> : null}
      <div className="c-crm__actions">
        {s.eligible ? (
          <button type="button" className="c-pill-btn" onClick={resend} disabled={busy || !s.configured} title={s.configured ? 'Volta a enviar esta lead para o CRM' : 'O servidor ainda não tem o CRM ligado (CRM_URL)'}>
            {busy ? 'A enviar…' : s.status === 'sent' ? 'Reenviar para o CRM' : 'Enviar para o CRM'}
          </button>
        ) : null}
        <a className="c-pill-btn" href={`${api}/doc`} download>
          Doc da lead (.md)
        </a>
      </div>
    </div>
  )
}

export default CrmStatus
