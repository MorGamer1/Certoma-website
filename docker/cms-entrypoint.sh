#!/bin/sh
# Arranque do CMS no Docker: segredo -> estrutura da base de dados -> conteúdo inicial (1.ª vez) -> servidor.
set -e
cd /app/cms
mkdir -p data media

# 0. Na primeira vez é obrigatória uma palavra-passe de administrador a sério.
if [ ! -f data/.seeded ]; then
  if [ -z "$ADMIN_PASSWORD" ] || [ "$ADMIN_PASSWORD" = "certoma-local" ]; then
    echo "[certoma-cms] ERRO: define ADMIN_PASSWORD (uma palavra-passe a sério) nas variáveis do stack." >&2
    exit 1
  fi
fi

# 1. Segredo das sessões: usa PAYLOAD_SECRET se vier do Portainer; senão gera um e guarda-o no volume.
if [ -z "$PAYLOAD_SECRET" ]; then
  [ -f data/.payload-secret ] || node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" > data/.payload-secret
  PAYLOAD_SECRET="$(cat data/.payload-secret)"
  export PAYLOAD_SECRET
fi

# 2. A base de dados acompanha os campos (como no "npm run dev"). Sem perguntas: se houver perda de dados, não aplica.
echo "[certoma-cms] A sincronizar a estrutura da base de dados…"
# Depois de o Drizzle reconstruir uma tabela (ex.: novo campo de relação), a sincronização seguinte falha uma vez com
# "index … already exists" sem mexer nos dados; à segunda corre bem. Por isso tenta duas vezes.
NODE_ENV=development npx payload run scripts/sync-schema.ts < /dev/null \
  || { echo "[certoma-cms] A sincronização falhou; nova tentativa…"; NODE_ENV=development npx payload run scripts/sync-schema.ts < /dev/null; } \
  || echo "[certoma-cms] AVISO: a sincronização falhou ou foi recusada (ver acima). A continuar."

# 3. Primeira vez: carrega o conteúdo de exemplo e cria o administrador (ADMIN_EMAIL / ADMIN_PASSWORD).
if [ ! -f data/.seeded ]; then
  echo "[certoma-cms] Primeira vez: a carregar o conteúdo inicial…"
  SEED_ADMIN_EMAIL="${ADMIN_EMAIL:-admin@certoma.local}" SEED_ADMIN_PASSWORD="$ADMIN_PASSWORD" \
    PAYLOAD_SKIP_PUSH=1 NODE_ENV=development npx payload run src/seed/index.ts < /dev/null
  touch data/.seeded
fi

# 3b. Catálogo (cms/src/seed/catalog.json): importa de novo só quando o ficheiro mudou (ex.: categorias novas num deploy).
CAT_HASH="$(sha1sum src/seed/catalog.json | cut -d' ' -f1)"
if [ "$(cat data/.catalog-hash 2>/dev/null)" != "$CAT_HASH" ]; then
  echo "[certoma-cms] catalog.json mudou: a importar categorias e produtos…"
  if PAYLOAD_SKIP_PUSH=1 NODE_ENV=development npx payload run scripts/import-catalog.ts < /dev/null; then
    echo "$CAT_HASH" > data/.catalog-hash
  else
    echo "[certoma-cms] AVISO: a importação do catálogo falhou (ver acima). A continuar com os dados que existem."
  fi
fi

# 3c. Páginas de produto (passo 5): copia o conteúdo das fichas do site antigo (src/seed/product-pages.json) para o
#     separador "Página do produto" de cada produto. Cada produto só é importado uma vez; o que se editar no CMS fica.
#     Ao guardar cada produto, a lista "Textos alternativos das imagens" atualiza-se sozinha.
PAGES_HASH="$(sha1sum src/seed/product-pages.json scripts/import-product-pages.ts src/lib/rich-text.mjs src/lib/product-page-data.mjs | sha1sum | cut -d' ' -f1)"
if [ "$(cat data/.product-pages-hash 2>/dev/null)" != "$PAGES_HASH" ]; then
  echo "[certoma-cms] a importar o conteúdo das páginas de produto…"
  if PAYLOAD_SKIP_PUSH=1 NODE_ENV=development npx payload run scripts/import-product-pages.ts < /dev/null; then
    echo "$PAGES_HASH" > data/.product-pages-hash
  else
    echo "[certoma-cms] AVISO: a importação das páginas de produto falhou (ver acima). A continuar; o site usa o conteúdo antigo."
  fi
fi

# 3d. Passo 8: notícias e catálogos lidos do site antigo (src/seed/content-passo8.json). Só cria os que faltam.
C8_HASH="$(sha1sum src/seed/content-passo8.json scripts/import-content-passo8.ts | sha1sum | cut -d' ' -f1)"
if [ "$(cat data/.content-passo8-hash 2>/dev/null)" != "$C8_HASH" ]; then
  echo "[certoma-cms] a importar notícias e catálogos do site antigo…"
  if PAYLOAD_SKIP_PUSH=1 NODE_ENV=development npx payload run scripts/import-content-passo8.ts < /dev/null; then
    echo "$C8_HASH" > data/.content-passo8-hash
  else
    echo "[certoma-cms] AVISO: a importação de notícias/catálogos falhou (ver acima). A continuar."
  fi
fi

# 3e. Passo 9: Definições do site › Instalações e Redes sociais, a partir da página Contactos e do rodapé (só o que está vazio).
S9_HASH="$(sha1sum scripts/import-site-settings.ts src/lib/org-data.mjs | sha1sum | cut -d' ' -f1)"
if [ "$(cat data/.site-settings-hash 2>/dev/null)" != "$S9_HASH" ]; then
  if PAYLOAD_SKIP_PUSH=1 NODE_ENV=development npx payload run scripts/import-site-settings.ts < /dev/null; then
    echo "$S9_HASH" > data/.site-settings-hash
  else
    echo "[certoma-cms] AVISO: o preenchimento das Definições do site falhou (ver acima). A continuar."
  fi
fi

# 3f. Proposta de nova página inicial (/inicio-new): blocos de código e página, de src/seed/home-new.mjs.
#     Blocos mudados no CMS não são substituídos; a página só é criada se não existir.
HN_HASH="$(sha1sum src/seed/home-new.mjs scripts/import-home-new.ts | sha1sum | cut -d' ' -f1)"
if [ "$(cat data/.home-new-hash 2>/dev/null)" != "$HN_HASH" ]; then
  if PAYLOAD_SKIP_PUSH=1 NODE_ENV=development npx payload run scripts/import-home-new.ts < /dev/null; then
    echo "$HN_HASH" > data/.home-new-hash
  else
    echo "[certoma-cms] AVISO: a criação da página inicio-new falhou (ver acima). A continuar."
  fi
fi

# 4. Servidor de produção, a escutar em todas as interfaces do container (o teu PC continua com 127.0.0.1).
echo "[certoma-cms] Pronto em http://0.0.0.0:3000/admin"
exec npx next start -H 0.0.0.0 -p 3000
