/**
 * Aviso "Por implementar": marca partes do redesign que já estão desenhadas mas ainda não funcionam no CMS.
 * Lista completa no vault: Hidromaster Certoma/Website Rebuild/17 Certoma CMS Redesign.
 */
import React from 'react'
import { Icon } from './Icon'

export const Aviso: React.FC<{ children?: React.ReactNode; title?: string; inline?: boolean }> = ({ children, title, inline }) => {
  if (inline) {
    return (
      <span className="c-aviso c-aviso--pill" title={title ?? 'Desenhado no redesign; ainda não funciona no CMS.'}>
        <Icon name="alert" size={13} strokeWidth={2} />
        {children ?? 'Por implementar'}
      </span>
    )
  }
  return (
    <div className="c-aviso c-aviso--banner" role="note">
      <Icon name="alert" size={18} strokeWidth={2} />
      <div>
        <strong>{title ?? 'Por implementar'}</strong>
        {children ? <span> {children}</span> : null}
      </div>
    </div>
  )
}
