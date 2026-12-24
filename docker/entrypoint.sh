#!/bin/sh
set -e

echo "=== ZoraFund Startup ==="

# Wait for database to be ready
echo "Waiting for database..."
until php artisan db:monitor --databases=pgsql 2>/dev/null | grep -q "OK" || php -r "
try {
    \$pdo = new PDO(
        'pgsql:host='.getenv('DB_HOST').';port='.(getenv('DB_PORT')?:'5432').';dbname='.getenv('DB_DATABASE'),
        getenv('DB_USERNAME'),
        getenv('DB_PASSWORD')
    );
    echo 'ok';
} catch(Exception \$e) {
    exit(1);
}
" 2>/dev/null | grep -q "ok"; do
    echo "  Database not ready, retrying in 2s..."
    sleep 2
done
echo "  Database ready."

# Only run migrations, seeders, and route/config caching on the primary app container
# (or when RUN_MIGRATIONS=true) so queue/scheduler containers do not race on startup.
if [ "${RUN_MIGRATIONS:-true}" = "true" ] && { [ "$#" -eq 0 ] || [ "$1" = "php-fpm" ]; }; then
    # Run migrations (safe to run multiple times)
    echo "Running migrations..."
    php artisan migrate --force --no-interaction
    echo "  Migrations done."

    # Run essential seeders (all use updateOrCreate — safe to repeat)
    echo "Running seeders..."
    php artisan db:seed --class=AdminRolesAndPermissionsSeeder --force --no-interaction
    php artisan db:seed --class=SystemSettingSeeder --force --no-interaction
    php artisan db:seed --class=SubscriptionPlanSeeder --force --no-interaction
    echo "  Seeders done."

    # Cache config and routes for production performance
    echo "Optimizing..."
    php artisan config:cache
    php artisan route:cache
    php artisan view:cache
    echo "  Optimization done."
fi

if [ "$#" -gt 0 ]; then
    echo "=== Startup complete, launching: $* ==="
    exec "$@"
else
    echo "=== Startup complete, launching php-fpm ==="
    exec php-fpm
fi
