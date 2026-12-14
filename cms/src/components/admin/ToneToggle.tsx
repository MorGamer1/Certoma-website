'use client'
/** Versões do backoffice: Escuro / Claro (tema do Payload, guardado num cookie). Sem escolha feita, começa no escuro, como no desenho. */
import { useConfig, useTheme } from '@payloadcms/ui'
import React, { useEffect } from 'react'
import { Icon } from './Icon'

export const ToneToggle: React.FC = () => {
  const { theme, setTheme } = useTheme()
  const { config } = useConfig()

  useEffect(() => {
    const cookie = `${config.cookiePrefix || 'payload'}-theme=`
    if (!document.cookie.split('; ').some((c) => c.startsWith(cookie))) setTheme('dark')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <>
    {/* telemóvel: um só botão que troca entre escuro e claro */}
    <button
      aria-label={next === 'light' ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'}
      className="c-icon-btn c-theme-btn"
      onClick={() => setTheme(next)}
      title={next === 'light' ? 'Modo claro' : 'Modo escuro'}
      type="button"
    >
      <Icon name="contrast" />
    </button>
    <div aria-label="Tema" className="c-seg c-theme-seg" role="group">
      <button aria-pressed={theme === 'dark'} className={theme === 'dark' ? 'is-on' : ''} onClick={() => setTheme('dark')} type="button">
        Escuro
      </button>
      <button aria-pressed={theme === 'light'} className={theme === 'light' ? 'is-on' : ''} onClick={() => setTheme('light')} type="button">
        Claro
      </button>
    </div>
    </>
  )
}
