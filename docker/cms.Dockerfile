# CMS (Payload + Next.js). Contexto do build: a raiz do repositório.
FROM node:22-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app/cms

# dependências primeiro (fica em cache enquanto o package-lock não mudar)
COPY cms/package.json cms/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY cms/ ./
# o build não precisa da base de dados real; estes valores só servem para o Next compilar
RUN PAYLOAD_SECRET=build-only DATABASE_URL=file:/tmp/build.db npm run build && rm -f /tmp/build.db

COPY docker/cms-entrypoint.sh /usr/local/bin/cms-entrypoint.sh
RUN chmod +x /usr/local/bin/cms-entrypoint.sh

ENV NODE_ENV=production
EXPOSE 3000
VOLUME ["/app/cms/data", "/app/cms/media"]
CMD ["cms-entrypoint.sh"]
