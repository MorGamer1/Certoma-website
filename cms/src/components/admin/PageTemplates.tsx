/**
 * Topo da lista de Páginas (Penpot: "Páginas — Modelos e lista"): "Começar a partir de um modelo".
 * Os modelos ainda não existem no CMS: os cartões estão desenhados com aviso e "Em branco" cria uma página normal.
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { OnlyList } from './OnlyList'
import { Aviso } from './Aviso'
import { Icon } from './Icon'

const TEMPLATES = [
  { name: 'Página inicial', sub: '5 blocos · Início', kind: 'home' },
  { name: 'Serviço', sub: '4 blocos · Aluguer, Assistência', kind: 'service' },
  { name: 'Texto', sub: '1 bloco · Políticas', kind: 'text' },
  { name: 'Contactos', sub: '2 blocos · Moradas + formulário', kind: 'contacts' },
  { name: 'Formulário', sub: '1 bloco · Pedir orçamento', kind: 'form' },
]

const Mini: React.FC<{ kind: string }> = ({ kind }) => (
  <span className={`c-mini c-mini--${kind}`} aria-hidden="true">
    {Array.from({ length: 12 }, (_, i) => (
      <i key={i} />
    ))}
  </span>
)

export function PageTemplates(props: ServerProps) {
  const admin = props.payload.config.routes.admin
  return (
    <OnlyList>
    <section className="c-templates">
      <p className="c-sub">Uma página é um título e uma lista de blocos por ordem. O menu do site é a árvore de páginas.</p>
      <div className="c-section-head">
        <div>
          <h2>Começar a partir de um modelo</h2>
          <p className="c-muted">Um modelo é uma lista de blocos já arrumada. Depois de criada, a página muda-se à vontade.</p>
        </div>
        <Aviso inline title="Os modelos de página ainda não existem no CMS. Para já, crie em branco e acrescente os blocos." />
      </div>
      <div className="c-templates__grid">
        <a className="c-card c-template" href={`${admin}/collections/pages/create`}>
          <span className="c-template__thumb c-template__thumb--blank">
            <span className="c-template__plus"><Icon name="plus" size={24} /></span>
          </span>
          <strong>Em branco</strong>
          <small>Sem blocos</small>
        </a>
        {TEMPLATES.map((t) => (
          <span className="c-card c-template is-soon" key={t.kind} title="Modelos de página: por implementar">
            <span className="c-template__thumb">
              <Mini kind={t.kind} />
            </span>
            <strong>{t.name}</strong>
            <small>{t.sub}</small>
          </span>
        ))}
      </div>
      <h2 className="c-list-title">Todas as páginas</h2>
    </section>
    </OnlyList>
  )
}

export default PageTemplates
