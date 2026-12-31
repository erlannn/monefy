#!/bin/sh
set -e

mkdir -p \
    /tmp/views \
    /tmp/storage/framework/cache/data \
    /tmp/storage/framework/sessions \
    /tmp/storage/framework/views \
    /tmp/storage/logs \
    /tmp/caddy/config \
    /tmp/caddy/data

if [ -n "${APP_KEY:-}" ]; then
    php artisan config:cache --no-ansi
    php artisan route:cache --no-ansi
    php artisan view:cache --no-ansi
fi

exec "$@"
