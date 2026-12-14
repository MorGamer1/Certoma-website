/**
 * Topo das listas de Utilizadores e de Chaves de acesso (Penpot: "Utilizadores — Papéis e permissões",
 * "Chaves de acesso — Lista"). Contagens reais, com as permissões de quem está a ver.
 */
import type { ServerProps } from 'payload'
import React from 'react'
import { Icon } from './Icon'
import { OnlyList } from './OnlyList'

const count = async (props: ServerProps, collection: string, where?: object) => {
  try {
    return (await props.payload.count({ collection: collection as never, where: where as never, user: props.user, overrideAccess: false })).totalDocs
  } catch {
    return null
  }
}

export async function UsersHead(props: ServerProps) {
  const roles = [
    { value: 'owner', label: 'Proprietário', tone: 'purple', text: 'Tudo, incluindo Administradores e todas as chaves. Há sempre pelo menos um.' },
    { value: 'admin', label: 'Administrador', tone: 'blue', text: 'Todo o conteúdo. Gere Editores, as permissões e as chaves deles.' },
    { value: 'editor', label: 'Editor', tone: 'green', text: 'Só o que a tabela de permissões da conta deixar.' },
  ]
  const n = await Promise.all(roles.map((r) => count(props, 'users', { role: { equals: r.value } })))
  const admin = props.payload.config.routes.admin
  return (
    <OnlyList>
      <p className="c-sub">Quem entra no backoffice e o que cada conta pode ver, editar e publicar.</p>
      <div className="c-info-cards">
        {roles.map((r, i) => (
          <div className="c-card c-info-card" key={r.value}>
            <span className={`c-role c-role--${r.tone}`}>{r.label}</span>
            <strong className="c-info-card__n">{n[i] ?? '—'}</strong>
            <p>{r.text}</p>
          </div>
        ))}
      </div>
      <a className="c-card c-note" href={`${admin}/collections/access-keys`}>
        <Icon name="key" />
        <span className="c-two">
          <strong>As chaves de API e MCP estão em Sistema › Chaves de acesso</strong>
          <small>Cada chave pertence a uma conta e pode ter menos permissões do que ela. Só Proprietário e Administradores as criam.</small>
        </span>
        <span className="c-pill-btn">Ver chaves de acesso</span>
      </a>
    </OnlyList>
  )
}

export function AccessKeysHead() {
  const cards = [
    { icon: 'key' as const, title: 'Nunca mais do que a conta', text: 'O que a chave pode fazer = permissões da conta ∩ limites da chave.' },
    { icon: 'check' as const, title: 'Limites por área', text: 'Escolhe, área a área, o que a chave vê, cria, edita, apaga ou publica.' },
    { icon: 'globe' as const, title: 'REST e MCP', text: 'REST para integrações e scripts. MCP para assistentes de IA como o Claude.' },
  ]
  return (
    <OnlyList>
      <p className="c-sub">Acesso por REST e MCP. Cada chave pertence a uma conta e tem os seus próprios limites.</p>
      <div className="c-info-cards">
        {cards.map((c) => (
          <div className="c-card c-info-card c-info-card--row" key={c.title}>
            <span className="c-icon-btn c-icon-btn--sq"><Icon name={c.icon} size={18} /></span>
            <span className="c-two">
              <strong>{c.title}</strong>
              <small>{c.text}</small>
            </span>
          </div>
        ))}
      </div>
      <p className="c-muted c-foot-note">
        Administradores veem e gerem só as chaves de Editores. As chaves de Administradores e do Proprietário só o Proprietário vê.
      </p>
    </OnlyList>
  )
}
