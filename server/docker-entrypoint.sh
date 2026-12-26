#!/usr/bin/env bash
set -e

php artisan config:clear || true
php artisan migrate --force || true

if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
  php artisan db:seed --force || true
fi

exec php artisan serve --host=0.0.0.0 --port="${PORT:-8000}"
