# Image produksi LogikaKu untuk Vercel Container Runtime (FrankenPHP).
# Rahasia (APP_KEY, DB_*, MAIL_*) diisi di dashboard Vercel, tidak pernah di sini.
FROM composer:2 AS paket
WORKDIR /app
COPY composer.json composer.lock ./
# Versi PHP dan ekstensi yang dipakai ada di image akhir, bukan di image composer ini.
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist --ignore-platform-reqs
COPY . .
RUN composer dump-autoload --no-dev --optimize --no-scripts --ignore-platform-reqs

FROM dunglas/frankenphp:1-php8.3-bookworm
RUN install-php-extensions pdo_pgsql
WORKDIR /app
ENV PORT=80 \
    APP_NAME=LogikaKu \
    APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    LOG_LEVEL=warning \
    DB_CONNECTION=pgsql \
    DB_PORT=5432 \
    DB_DATABASE=postgres \
    DB_SSLMODE=require \
    SESSION_DRIVER=database \
    SESSION_LIFETIME=120 \
    SESSION_SECURE_COOKIE=true \
    SESSION_SAME_SITE=lax \
    CACHE_STORE=database
COPY --from=paket --chown=www-data:www-data /app /app
COPY Caddyfile /etc/frankenphp/Caddyfile
# ETag dari isi berkas, dibaca Caddyfile (lihat penjelasan di sana).
RUN find public -type f ! -name '*.php' ! -name '.*' -exec sh -c \
    'for f; do printf "\"%s\"" "$(sha256sum "$f" | cut -c1-32)" > "$f.etag"; done' sh {} +
# Folder storage tidak ikut disalin (lihat .vercelignore), jadi dibuat di sini.
# config:cache sengaja tidak dijalankan: rahasia baru ada saat container menyala.
RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && php artisan package:discover --ansi \
    && php artisan event:cache \
    && php artisan route:cache \
    && php artisan view:cache \
    && chown -R www-data:www-data storage bootstrap/cache /data /config \
    && setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp
USER www-data
EXPOSE 80
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile"]
