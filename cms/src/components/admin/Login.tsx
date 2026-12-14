/** Ecrã "Entrar" (Penpot: "Entrar"): logótipo, título e painel azul da marca à direita. */
import React from 'react'

export const Logo: React.FC = () => (
  <div className="c-logo">
    <span className="c-nav__logo" aria-hidden="true">C</span>
    <span className="c-nav__brand-text">
      <strong>certoma</strong>
      <small>Backoffice</small>
    </span>
  </div>
)

export const LogoIcon: React.FC = () => (
  <span className="c-nav__logo" aria-hidden="true">C</span>
)

export const BeforeLogin: React.FC = () => (
  <>
    <div className="c-login-head">
      <h1>Entrar</h1>
      <p>Use o email e a palavra-passe da sua conta da equipa.</p>
    </div>
    <aside className="c-login-brand" aria-hidden="true">
      <svg className="c-login-lines" preserveAspectRatio="none" viewBox="0 0 704 868">
        {Array.from({ length: 26 }, (_, k) => (
          <path
            d={`M${-40 + k * 14} 868 C ${180 + k * 10} ${560 - k * 6}, ${360 - k * 4} ${320 + k * 5}, 744 ${80 + k * 16}`}
            fill="none"
            key={k}
            stroke="currentColor"
            strokeOpacity="0.1"
          />
        ))}
      </svg>
      <div className="c-login-brand__text">
        <span className="c-eyebrow">1986 – 2026</span>
        <p className="c-login-brand__title">A QUALIDADE APROXIMA-NOS<br />HÁ 40 ANOS</p>
        <p className="c-login-brand__sub">Backoffice do site certoma.pt: páginas, produtos, notícias e pedidos num só sítio.</p>
      </div>
    </aside>
  </>
)

export const AfterLogin: React.FC = () => (
  <p className="c-login-foot">Sem conta? Peça a um administrador para o convidar.</p>
)
