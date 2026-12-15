'use client'
/** Estado da medição, no topo de "Análise e cookies": o que vai acontecer no site com o que está no formulário. */
import { useFormFields } from '@payloadcms/ui'
import React from 'react'
import { Icon } from './Icon'

export const AnalyticsStatus: React.FC = () => {
  const enabled = useFormFields(([f]) => Boolean(f.enabled?.value))
  const ga4 = useFormFields(([f]) => String(f.ga4Id?.value ?? '').trim())
  const gtm = useFormFields(([f]) => String(f.gtmId?.value ?? '').trim())
  const domains = useFormFields(([f]) => String(f.domains?.value ?? '').trim())

  let tone = 'red'
  let title = 'Desligado: o site não mede nada nem mostra o aviso de cookies.'
  if (enabled && !ga4 && !gtm) {
    tone = 'orange'
    title = 'Ligado, mas sem ID do GA4 nem contentor do Tag Manager: ainda não mede nada.'
  } else if (enabled) {
    tone = 'green'
    title = `A medir com ${[ga4 && `Google Analytics 4 (${ga4})`, gtm && `Tag Manager (${gtm})`].filter(Boolean).join(' e ')}, depois de a pessoa aceitar.`
  }
  return (
    <div className="c-analytics-status">
      <div className={`c-aviso c-aviso--banner c-analytics-status__main c-tone--${tone}`} role="status">
        <i className={`c-dot c-bg--${tone}`} />
        <span>
          <strong>{title}</strong>
          {enabled && (ga4 || gtm) ? <small>Domínios: {domains || '— (nenhum: não mede em lado nenhum)'}</small> : null}
        </span>
      </div>
      {enabled && ga4 && gtm ? (
        <div className="c-aviso c-aviso--banner c-analytics-status__warn" role="note">
          <Icon name="alert" />
          <span>
            Tem os dois preenchidos. No Tag Manager <strong>não</strong> crie também uma etiqueta do Google Analytics 4 com
            o mesmo ID ({ga4}): cada visita contaria duas vezes. Use o Tag Manager para os outros (Meta, Google Ads, LinkedIn…).
          </span>
        </div>
      ) : null}
    </div>
  )
}

export default AnalyticsStatus
