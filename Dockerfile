FROM node:22-alpine AS frontend-build

WORKDIR /workspace/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM composer:2 AS composer-bin

FROM php:8.3-cli AS laravel-build

RUN apt-get update \
    && apt-get install -y --no-install-recommends libcurl4-openssl-dev libonig-dev libsqlite3-dev libxml2-dev libzip-dev \
    && docker-php-ext-install curl mbstring pdo_mysql pdo_sqlite xml zip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer-bin /usr/bin/composer /usr/bin/composer
WORKDIR /app
RUN composer create-project laravel/laravel:^13.0 . --no-interaction --prefer-dist
RUN php artisan install:api --without-migration-prompt --no-interaction
COPY backend/ ./
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader \
    && rm -f .env

FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends libonig-dev \
    && docker-php-ext-install mbstring opcache pdo_mysql \
    && a2enmod rewrite headers \
    && sed -i 's#/var/www/html#/var/www/html/public#g' /etc/apache2/sites-available/000-default.conf \
    && printf '<Directory /var/www/html/public>\n    AllowOverride All\n    Require all granted\n</Directory>\n' \
        > /etc/apache2/conf-available/laravel.conf \
    && a2enconf laravel \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html
COPY --from=laravel-build --chown=www-data:www-data /app/ ./
COPY --from=frontend-build --chown=www-data:www-data /workspace/frontend/dist/ ./public/
COPY docker/entrypoint.sh /usr/local/bin/kharcha-entrypoint
RUN chmod +x /usr/local/bin/kharcha-entrypoint \
    && chown -R www-data:www-data storage bootstrap/cache

ENV APP_ENV=production \
    APP_DEBUG=false \
    DB_CONNECTION=mysql \
    SESSION_DRIVER=file \
    CACHE_STORE=file \
    QUEUE_CONNECTION=sync \
    LOG_CHANNEL=stderr \
    BILLING_DEMO_MODE=false

ENTRYPOINT ["kharcha-entrypoint"]
