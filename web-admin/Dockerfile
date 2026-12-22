FROM php:8.3-apache

# Install PostgreSQL client headers & aktifkan PDO PostgreSQL untuk Supabase
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev \
    && docker-php-ext-install pdo pdo_pgsql pgsql \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Salin aplikasi Web Admin PHP & REST API
WORKDIR /var/www/html
COPY . /var/www/html/

# Pastikan file konfigurasi lokal opsional tidak mengganggu di container
RUN rm -f /var/www/html/config/database.local.php \
    && chown -R www-data:www-data /var/www/html

# Render.com menetapkan port melalui environment variable PORT (default 10000)
EXPOSE 10000
CMD ["sh", "-c", "PORT=${PORT:-10000}; sed -i \"s/Listen 80/Listen ${PORT}/\" /etc/apache2/ports.conf; sed -i \"s/:80/:${PORT}/\" /etc/apache2/sites-available/000-default.conf; exec apache2-foreground"]
