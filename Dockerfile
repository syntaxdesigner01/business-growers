FROM php:8.3-apache

# PDO MySQL for the database, opcache for speed, rewrite + headers for routing and caching.
RUN docker-php-ext-install pdo_mysql opcache \
 && a2enmod rewrite headers

COPY docker/apache/vhost.conf /etc/apache2/sites-available/000-default.conf
COPY docker/php/php.ini /usr/local/etc/php/conf.d/zion.ini

WORKDIR /var/www/html
COPY . /var/www/html

RUN mkdir -p storage/cache \
 && chown -R www-data:www-data storage

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD curl -fs http://localhost/health || exit 1
