'use client'
/** Versões do backoffice: Escuro / Claro (tema do Payload, guardado num cookie). Sem escolha feita, começa no escuro, como no desenho. */
import { useConfig, useTheme } from '@payloadcms/ui'
import React, { useEffect } from 'react'

export const ToneToggle: React.FC = () => {
  const { theme, setTheme } = useTheme()
  const { config } = useConfig()

  useEffect(() => {
    const cookie = `${config.cookiePrefix || 'payload'}-theme=`
    if (!document.cookie.split('; ').some((c) => c.startsWith(cookie))) setTheme('dark')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div aria-label="Tema" className="c-seg" role="group">
      <button aria-pressed={theme === 'dark'} className={theme === 'dark' ? 'is-on' : ''} onClick={() => setTheme('dark')} type="button">
        Escuro
      </button>
      <button aria-pressed={theme === 'light'} className={theme === 'light' ? 'is-on' : ''} onClick={() => setTheme('light')} type="button">
        Claro
      </button>
    </div>
  )
}
