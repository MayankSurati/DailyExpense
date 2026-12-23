#!/usr/bin/env bash
# Creates a fresh Laravel 13 app in ./api and applies this project's backend files.
# Needs PHP 8.3+, Composer, and a running MySQL (see docker-compose.yml).
set -euo pipefail
cd "$(dirname "$0")"

[ -e api ] && { echo "./api already exists. Delete it to run setup again."; exit 1; }

composer create-project "laravel/laravel:^13.0" api
(cd api && php artisan install:api --without-migration-prompt --no-interaction)
cp -R backend/. api/

cd api
set_env() {
  grep -vE "^#? ?$1=" .env > .env.tmp || true
  echo "$1=$2" >> .env.tmp
  mv .env.tmp .env
}
set_env DB_CONNECTION mysql
set_env DB_HOST "${DB_HOST:-127.0.0.1}"
set_env DB_PORT "${DB_PORT:-3306}"
set_env DB_DATABASE "${DB_DATABASE:-expense_saas}"
set_env DB_USERNAME "${DB_USERNAME:-expense}"
set_env DB_PASSWORD "${DB_PASSWORD:-secret}"
set_env BILLING_DEMO_MODE true

php artisan migrate --seed
echo "Done. Run: cd api && php artisan serve"
