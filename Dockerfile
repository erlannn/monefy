FROM dunglas/frankenphp:php8.5-bookworm AS php-base

RUN install-php-extensions \
    pdo_pgsql \
    pgsql \
    intl \
    bcmath \
    zip

FROM node:22-bookworm-slim AS node-bin

FROM php-base AS builder

WORKDIR /app

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=node-bin /usr/local/bin/node /usr/local/bin/node
COPY --from=node-bin /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-progress \
    --prefer-dist \
    --no-scripts \
    --optimize-autoloader

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .

RUN mkdir -p bootstrap/cache \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && APP_ENV=production APP_DEBUG=false CACHE_STORE=array SESSION_DRIVER=array APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')" npm run build \
    && rm -rf node_modules

FROM php-base AS runtime

WORKDIR /app

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    SESSION_DRIVER=database \
    CACHE_STORE=database \
    QUEUE_CONNECTION=sync \
    INERTIA_SSR_ENABLED=false \
    LARAVEL_STORAGE_PATH=/tmp/storage \
    VIEW_COMPILED_PATH=/tmp/views \
    APP_CONFIG_CACHE=/tmp/config.php \
    APP_ROUTES_CACHE=/tmp/routes.php \
    APP_EVENTS_CACHE=/tmp/events.php \
    XDG_CONFIG_HOME=/tmp/caddy/config \
    XDG_DATA_HOME=/tmp/caddy/data

COPY --from=builder /app /app
COPY docker/php.ini /usr/local/etc/php/conf.d/99-production.ini
COPY Caddyfile /etc/caddy/Caddyfile
COPY docker/entrypoint.sh /usr/local/bin/docker-entrypoint

RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint \
    && chmod +x /usr/local/bin/docker-entrypoint

EXPOSE 80

ENTRYPOINT ["docker-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/caddy/Caddyfile"]
