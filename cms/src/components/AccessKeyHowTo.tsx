'use client'
/** Como usar uma chave de acesso: passos e exemplos prontos a copiar (API REST e MCP). */
import { useEffect, useState } from 'react'

const code: React.CSSProperties = {
  display: 'block', margin: '6px 0 12px', padding: '8px 10px', borderRadius: 4, background: 'var(--theme-elevation-100)',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-all',
}

export const AccessKeyHowTo: React.FC = () => {
  const [origin, setOrigin] = useState('https://o-teu-cms')
  useEffect(() => { setOrigin(window.location.origin) }, [])
  return (
    <details style={{ margin: '0 0 24px', padding: '10px 14px', border: '1px solid var(--theme-elevation-150)', borderRadius: 6, background: 'var(--theme-elevation-50)' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Como se cria e se usa uma chave</summary>
      <ol style={{ margin: '10px 0', paddingLeft: 20, fontSize: 14, lineHeight: 1.6 }}>
        <li>Dá um nome à chave, escolhe a <strong>conta</strong> e liga só o que a chave deve alcançar.</li>
        <li>Na coluna da direita, ativa a chave de API e carrega em “Gerar nova chave de API”. <strong>Copia-a antes de gravar</strong>: depois de gravada não volta a ser mostrada (se a perderes, gera outra).</li>
        <li>Grava. Para parar a chave a qualquer momento, desmarca “Ativa”.</li>
      </ol>
      <strong style={{ fontSize: 14 }}>API REST</strong>
      <code style={code}>{`curl -H "Authorization: access-keys API-Key <a-tua-chave>" ${origin}/api/news?limit=3`}</code>
      <strong style={{ fontSize: 14 }}>MCP (assistentes de IA)</strong>
      <code style={code}>{`URL: ${origin}/api/mcp\nCabeçalho: Authorization: Bearer <a-tua-chave>\n\nClaude Code:\nclaude mcp add --transport http certoma ${origin}/api/mcp --header "Authorization: Bearer <a-tua-chave>"`}</code>
      <p style={{ margin: 0, fontSize: 13, opacity: 0.75 }}>
        O assistente só vê as ferramentas que a chave permite. Em Páginas e Produtos grava rascunhos; se a conta não puder publicar, um administrador publica no CMS.
      </p>
    </details>
  )
}
