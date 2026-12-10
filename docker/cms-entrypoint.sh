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
    NODE_ENV=development npx payload run src/seed/index.ts < /dev/null
  touch data/.seeded
fi

# 3b. Catálogo (cms/src/seed/catalog.json): importa de novo só quando o ficheiro mudou (ex.: categorias novas num deploy).
CAT_HASH="$(sha1sum src/seed/catalog.json | cut -d' ' -f1)"
if [ "$(cat data/.catalog-hash 2>/dev/null)" != "$CAT_HASH" ]; then
  echo "[certoma-cms] catalog.json mudou: a importar categorias e produtos…"
  if NODE_ENV=development npx payload run scripts/import-catalog.ts < /dev/null; then
    echo "$CAT_HASH" > data/.catalog-hash
  else
    echo "[certoma-cms] AVISO: a importação do catálogo falhou (ver acima). A continuar com os dados que existem."
  fi
fi

# 3c. Imagens das páginas de produto (src/seed/product-pages.json): cria em cada produto a lista
#     "Textos alternativos das imagens" (uma linha por imagem). Só quando o ficheiro muda; nunca apaga textos escritos.
IMG_HASH="$(sha1sum src/seed/product-pages.json src/lib/product-images.mjs | sha1sum | cut -d' ' -f1)"
if [ "$(cat data/.product-images-hash 2>/dev/null)" != "$IMG_HASH" ]; then
  echo "[certoma-cms] product-pages.json mudou: a preparar os textos alternativos das imagens…"
  if NODE_ENV=development npx payload run scripts/import-product-images.ts < /dev/null; then
    echo "$IMG_HASH" > data/.product-images-hash
  else
    echo "[certoma-cms] AVISO: a preparação dos textos alternativos falhou (ver acima). A continuar."
  fi
fi

# 4. Servidor de produção, a escutar em todas as interfaces do container (o teu PC continua com 127.0.0.1).
echo "[certoma-cms] Pronto em http://0.0.0.0:3000/admin"
exec npx next start -H 0.0.0.0 -p 3000
