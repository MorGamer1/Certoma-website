'use client'
/** Período do Painel (Penpot: "Este mês"): muda ?periodo= no endereço e o Painel volta a contar. */
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React from 'react'
import { Icon } from './Icon'
import { PERIODS } from './requestMeta'


export const PeriodSelect: React.FC<{ value: string }> = ({ value }) => {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const go = (v: string) => {
    const q = new URLSearchParams(params?.toString())
    if (v === 'mes') q.delete('periodo')
    else q.set('periodo', v)
    const qs = q.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname)
  }
  return (
    <label className="c-select c-select--live">
      <Icon name="cal" size={18} />
      <span className="sr-only">Período</span>
      <select onChange={(e) => go(e.target.value)} value={value}>
        {PERIODS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
      <Icon name="chevd" size={18} />
    </label>
  )
}
