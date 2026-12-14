'use client'
/** PT / EN no topo (Penpot: "Locale"). Muda o idioma do conteúdo que se está a editar, como o seletor do Payload. */
import { useConfig, useLocale } from '@payloadcms/ui'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React from 'react'

export const LocaleSwitch: React.FC = () => {
  const { config } = useConfig()
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const locales = config.localization ? config.localization.locales : []
  if (!locales.length) return null
  const go = (code: string) => {
    const q = new URLSearchParams(params?.toString())
    q.set('locale', code)
    router.push(`${pathname}?${q.toString()}`)
    router.refresh()
  }
  return (
    <div aria-label="Idioma do conteúdo" className="c-seg" role="group">
      {locales.map((l) => {
        const code = typeof l === 'string' ? l : l.code
        const on = locale?.code === code
        return (
          <button aria-pressed={on} className={on ? 'is-on' : ''} key={code} onClick={() => go(code)} type="button">
            {code.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
