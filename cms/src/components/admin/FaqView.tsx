/**
 * Perguntas frequentes (Penpot: "Perguntas frequentes — CMS"). Ainda NÃO existe coleção no CMS:
 * este ecrã mostra o desenho com aviso e as perguntas propostas (textos tirados do site atual, por validar pela Certoma).
 */
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import React from 'react'
import { Aviso } from './Aviso'
import { Icon } from './Icon'

const FAQS: [string, string, string, boolean, boolean][] = [
  ['Geral', 'Em que setores trabalha a Certoma?', 'blue', true, true],
  ['Geral', 'Onde ficam as instalações da Certoma?', 'blue', true, true],
  ['Geral', 'A Certoma é uma empresa certificada?', 'blue', true, false],
  ['Orçamentos e compra', 'Como peço um orçamento?', 'orange', true, true],
  ['Orçamentos e compra', 'Posso pedir que me liguem?', 'orange', true, true],
  ['Orçamentos e compra', 'Como recebo um catálogo?', 'orange', true, false],
  ['Aluguer (Renting)', 'O que é o Certoma Renting?', 'yellow', true, true],
  ['Aluguer (Renting)', 'O que está incluído na renda?', 'yellow', true, false],
  ['Assistência e peças', 'Fazem assistência em todo o país?', 'green', true, true],
  ['Assistência e peças', 'Onde são feitas as reparações?', 'green', true, false],
  ['Assistência e peças', 'Usam peças originais?', 'green', false, false],
  ['Recrutamento', 'Como me candidato a uma vaga?', 'red', true, false],
]
const CATS = ['Todas', 'Geral', 'Orçamentos e compra', 'Aluguer (Renting)', 'Assistência e peças', 'Recrutamento']

export function FaqView(props: AdminViewServerProps) {
  const { initPageResult, params, searchParams } = props
  const { req, permissions, visibleEntities, locale } = initPageResult
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user ?? undefined}
      viewActions={req.payload.config.admin?.components?.actions}
      visibleEntities={visibleEntities}
    >
      <div className="c-view">
        <header className="c-page-head">
          <div>
            <h1 className="c-h1">Perguntas frequentes</h1>
            <p className="c-sub">Aparecem em /perguntas-frequentes e no Google como dados estruturados (FAQPage).</p>
          </div>
          <div className="c-page-head__actions">
            <span className="c-pill-btn is-disabled"><Icon name="eye" /> Ver página</span>
            <span className="c-pill-btn c-pill-btn--white is-disabled"><Icon name="plus" /> Nova pergunta</span>
          </div>
        </header>
        <Aviso title="Por implementar: perguntas frequentes.">
          Ainda não existe a coleção nem a página no site. Este ecrã mostra o desenho com as 12 perguntas propostas (textos
          do site atual, a validar pela Certoma). Nada aqui é gravado.
        </Aviso>
        <div className="c-tabs">
          {CATS.map((c, i) => (
            <span className={`c-tab${i === 0 ? ' is-on' : ''}`} key={c}>
              {c} <b>{i === 0 ? 12 : FAQS.filter((f) => f[0] === c).length}</b>
            </span>
          ))}
        </div>
        <div className="c-faq">
          <section className="c-card c-faq__list">
            <div className="c-faq__cols">
              <span>Arraste para ordenar</span>
              <span>Online</span>
            </div>
            {FAQS.map(([cat, q, tone, online, en], i) => (
              <div className={`c-faq__row${i === 6 ? ' is-sel' : ''}`} key={q}>
                <span className="c-grip" aria-hidden="true" />
                <span className="c-two">
                  <strong>{q}</strong>
                  <small>
                    <i className={`c-dot c-bg--${tone}`} /> {cat}
                    <span className={`c-mini-chip${en ? '' : ' c-mini-chip--warn'}`}>{en ? 'PT · EN' : 'falta EN'}</span>
                  </small>
                </span>
                <span className={`c-switch${online ? ' is-on' : ''}`}><i /></span>
              </div>
            ))}
          </section>
          <section className="c-card c-faq__editor">
            <div className="c-card__head">
              <div>
                <h2>Editar pergunta</h2>
                <small className="c-muted">Pré-visualização do desenho</small>
              </div>
              <span className="c-seg c-seg--static"><button className="is-on" type="button">PT</button><button type="button">EN</button></span>
            </div>
            <label className="c-label">Pergunta</label>
            <div className="c-input">O que é o Certoma Renting?</div>
            <label className="c-label">Resposta</label>
            <div className="c-input c-input--rich">
              <div className="c-rich-bar"><b>B</b><i>I</i><Icon name="globe" size={16} /></div>
              <p>
                É um aluguer de longa duração dos nossos equipamentos, em que todos os custos estão incluídos numa renda fixa mensal.
                É uma alternativa à compra, com o equipamento e a duração ajustados às suas necessidades.
              </p>
            </div>
            <div className="c-grid2">
              <div>
                <label className="c-label">Categoria</label>
                <div className="c-input"><i className="c-dot c-bg--yellow" /> Aluguer (Renting)</div>
              </div>
              <div>
                <label className="c-label">Ligação “Saber mais” (opcional)</label>
                <div className="c-input">/aluguer-operacional</div>
              </div>
            </div>
            <div className="c-toggle-row"><span className="c-switch is-on"><i /></span><span><strong>Online</strong><small>Aparece no site e nos dados estruturados para o Google.</small></span></div>
            <div className="c-toggle-row"><span className="c-switch is-on"><i /></span><span><strong>Mostrar também em Aluguer operacional</strong><small>Repete esta pergunta no fim da página /aluguer-operacional.</small></span></div>
            <div className="c-card__foot">
              <span className="c-text-danger">Apagar</span>
              <span className="c-pill-btn is-disabled">Guardar rascunho</span>
              <span className="c-pill-btn c-pill-btn--accent is-disabled">Publicar</span>
            </div>
          </section>
        </div>
      </div>
    </DefaultTemplate>
  )
}

export default FaqView
