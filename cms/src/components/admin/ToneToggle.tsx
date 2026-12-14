'use client'
/**
 * Versões do backoffice: Escuro / Claro (tema do Payload, guardado num cookie) e P&B, só cinzentos (guardado neste browser).
 * Sem escolha feita, começa no escuro, como no desenho.
 */
import { useConfig, useTheme } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'
import { Icon } from './Icon'

const KEY = 'certoma-cms-tone'

export const ToneToggle: React.FC = () => {
  const { theme, setTheme } = useTheme()
  const { config } = useConfig()
  const [mono, setMono] = useState(false)

  useEffect(() => {
    const cookie = `${config.cookiePrefix || 'payload'}-theme=`
    if (!document.cookie.split('; ').some((c) => c.startsWith(cookie))) setTheme('dark')
    let m = false
    try {
      m = window.localStorage.getItem(KEY) === 'mono'
    } catch {}
    setMono(m)
    document.documentElement.dataset.tone = m ? 'mono' : 'color'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleMono = () => {
    const m = !mono
    setMono(m)
    document.documentElement.dataset.tone = m ? 'mono' : 'color'
    try {
      window.localStorage.setItem(KEY, m ? 'mono' : 'color')
    } catch {}
  }

  return (
    <>
      <div aria-label="Tema" className="c-seg" role="group">
        <button aria-pressed={theme === 'dark'} className={theme === 'dark' ? 'is-on' : ''} onClick={() => setTheme('dark')} type="button">
          Escuro
        </button>
        <button aria-pressed={theme === 'light'} className={theme === 'light' ? 'is-on' : ''} onClick={() => setTheme('light')} type="button">
          Claro
        </button>
      </div>
      <button
        aria-label="Preto e branco"
        aria-pressed={mono}
        className={`c-icon-btn c-tone-btn${mono ? ' is-on' : ''}`}
        onClick={toggleMono}
        title={mono ? 'Voltar às cores' : 'Preto e branco (só cinzentos)'}
        type="button"
      >
        <Icon name="contrast" />
      </button>
    </>
  )
}
