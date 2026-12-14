'use client'
/**
 * Separador SEO (Penpot: "Editar página — Início · SEO"): contadores, verificação e pré-visualização no Google e ao
 * partilhar. Lê o que está escrito no formulário (não grava nada).
 */
import { useFormFields, useLocale } from '@payloadcms/ui'
import React from 'react'
import { Icon } from './Icon'

const val = (f: unknown) => (f && typeof f === 'object' && 'value' in f ? (f as { value?: unknown }).value : undefined)

const Meter: React.FC<{ n: number; min: number; max: number }> = ({ n, min, max }) => {
  const ok = n >= min && n <= max
  return (
    <div className="c-meter">
      <div className="c-meter__bar"><i className={ok ? 'is-ok' : 'is-warn'} style={{ width: `${Math.min(100, (n / max) * 100)}%` }} /></div>
      <div className="c-meter__row">
        <span>{n === 0 ? 'Vazio: usa-se o título' : ok ? 'Bom tamanho' : n < min ? 'Demasiado curto' : 'Demasiado comprido'}</span>
        <b className={ok ? 'is-ok' : 'is-warn'}>
          {n} / {max}
        </b>
      </div>
    </div>
  )
}

export const SeoPreview: React.FC = () => {
  const locale = useLocale()
  const f = useFormFields(([fields]) => ({
    title: val(fields['title']) as string | undefined,
    name: val(fields['name']) as string | undefined,
    slug: val(fields['slug']) as string | undefined,
    seoTitle: val(fields['seo.title']) as string | undefined,
    seoDesc: val(fields['seo.description']) as string | undefined,
    seoImage: val(fields['seo.image']),
    h1: val(fields['h1']) as string | undefined,
  }))
  const base = (f.title || f.name || '').trim()
  const title = (f.seoTitle || '').trim()
  const desc = (f.seoDesc || '').trim()
  const shownTitle = title || (base ? `${base} | Certoma` : 'Certoma')
  const path = !f.slug || f.slug === 'inicio' ? '' : `/${f.slug}`
  const checks: [boolean, string][] = [
    [title.length >= 30 && title.length <= 60, 'Título entre 30 e 60 caracteres'],
    [desc.length >= 120 && desc.length <= 160, 'Descrição entre 120 e 160 caracteres'],
    [Boolean(f.slug !== 'inicio' || (f.h1 || '').trim()), f.slug === 'inicio' ? 'Título principal (H1) preenchido' : 'Um só H1 na página (o título)'],
    [Boolean(f.seoImage), 'Imagem de partilha escolhida'],
  ]
  const ok = checks.filter((c) => c[0]).length

  return (
    <div className="c-seo">
      <section className="c-card c-seo__checks">
        <div className="c-card__head">
          <h2>Verificação</h2>
          <span className={`c-status ${ok === checks.length ? 'c-status--done' : 'c-status--warn'}`}>
            {ok} de {checks.length} ok
          </span>
        </div>
        <Meter max={60} min={30} n={title.length} />
        <Meter max={160} min={120} n={desc.length} />
        <ul className="c-checks">
          {checks.map(([good, label]) => (
            <li className={good ? 'is-ok' : 'is-warn'} key={label}>
              <span><Icon name={good ? 'check' : 'alert'} size={12} strokeWidth={2.4} /></span>
              {label}
            </li>
          ))}
        </ul>
        <p className="c-muted c-small">A editar em {String(locale?.label ?? locale?.code ?? 'PT')}. Mude o idioma no topo para escrever a versão inglesa.</p>
      </section>

      <section className="c-seo__preview">
        <h3 className="c-eyebrow-label">No Google</h3>
        <div className="c-serp">
          <div className="c-serp__site">
            <span className="c-serp__fav">C</span>
            <span>
              Certoma
              <small>https://www.certoma.pt{path}</small>
            </span>
          </div>
          <div className="c-serp__title">{shownTitle}</div>
          <div className="c-serp__desc">{desc || 'Sem descrição: o Google escolhe um excerto da página.'}</div>
        </div>
        <h3 className="c-eyebrow-label">Ao partilhar (Facebook, LinkedIn, WhatsApp)</h3>
        <div className="c-share">
          <div className="c-share__img">{f.seoImage ? <span>Imagem escolhida</span> : <span>Sem imagem de partilha</span>}</div>
          <div className="c-share__body">
            <small>CERTOMA.PT</small>
            <strong>{shownTitle}</strong>
            <span>{desc}</span>
          </div>
        </div>
      </section>
    </div>
  )
}

export default SeoPreview
