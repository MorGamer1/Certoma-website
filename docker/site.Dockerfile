# Site estático: nginx a servir as páginas + o gerador que as refaz quando o CMS muda.
# Contexto do build: a raiz do repositório.
FROM node:22-alpine
RUN apk add --no-cache nginx && rm -f /etc/nginx/http.d/default.conf

WORKDIR /app
# geradores (build.mjs, build-pages.mjs, layout…), recursos e os dados que eles leem; sem node_modules
COPY build.mjs build-pages.mjs build-maintenance.mjs layout.mjs page-blocks.mjs ./
COPY pages/ ./pages/
COPY assets/ ./assets/
COPY cms/src/lib/render-block.mjs ./cms/src/lib/render-block.mjs
COPY cms/src/seed/home-data.json cms/src/seed/inner-pages.json ./cms/src/seed/
COPY docker/site-builder.mjs ./docker/site-builder.mjs
COPY docker/site-nginx.conf /etc/nginx/http.d/site.conf
# regras da página "Em breve": começam vazias (site normal); o site-builder.mjs reescreve-as
RUN echo '# vazio' > /etc/nginx/certoma-maintenance.conf

ENV CMS_URL=http://cms:3000 OUT_DIR=/site CHECK_EVERY=15
EXPOSE 8080
CMD ["sh", "-c", "mkdir -p /site && nginx && exec node docker/site-builder.mjs"]
