# Site estático: nginx a servir as páginas + o gerador que as refaz quando o CMS muda.
# Contexto do build: a raiz do repositório.
FROM node:22-alpine
RUN apk add --no-cache nginx && rm -f /etc/nginx/http.d/default.conf

WORKDIR /app
# geradores (build.mjs, build-pages.mjs, layout…), recursos e os dados que eles leem; sem node_modules
COPY cms-preview.mjs analytics-config.mjs org-data.mjs content-pages.mjs headings.mjs build.mjs build-pages.mjs build-maintenance.mjs build-categories.mjs layout.mjs page-blocks.mjs seo.mjs check-seo.mjs build-seo-files.mjs build-redirects.mjs redirects.mjs redirects.json product-page.mjs ./
COPY pages/ ./pages/
COPY assets/ ./assets/
COPY cms/src/lib/org-data.mjs cms/src/lib/block-code.mjs cms/src/lib/render-block.mjs cms/src/lib/product-images.mjs cms/src/lib/product-page-data.mjs cms/src/lib/rich-text.mjs ./cms/src/lib/
COPY cms/src/seed/home-data.json cms/src/seed/inner-pages.json cms/src/seed/catalog.json cms/src/seed/product-pages.json cms/src/seed/content-passo8.json cms/src/seed/home-new.mjs ./cms/src/seed/
COPY docker/site-builder.mjs ./docker/site-builder.mjs
COPY docker/site-nginx.conf /etc/nginx/http.d/site.conf

ENV CMS_URL=http://cms:3000 OUT_DIR=/site CHECK_EVERY=15
EXPOSE 8080
CMD ["sh", "-c", "mkdir -p /site/releases && nginx && exec node docker/site-builder.mjs"]
