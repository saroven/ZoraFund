<?php

// ONE-TIME cPanel deploy runner — DELETE THIS FILE after use.
// Upload next to index.php (public_html), visit:
//   https://yourdomain.com/cpanel-migrate.php?secret=CHANGE_ME_32CHARS&action=clear
//   https://yourdomain.com/cpanel-migrate.php?secret=CHANGE_ME_32CHARS&action=migrate
//   https://yourdomain.com/cpanel-migrate.php?secret=CHANGE_ME_32CHARS&action=status
// Then DELETE via File Manager.

declare(strict_types=1);

const MIGRATE_SECRET = 'PqG4PYVkKoj6ZCigAT2zInUUIC9E3WiS';

if (($_GET['secret'] ?? '') !== MIGRATE_SECRET) {
    http_response_code(403);
    exit('Forbidden');
}

$action = $_GET['action'] ?? 'migrate';

set_time_limit(120);

// Resolve Laravel base dir: this file sits next to index.php
$base = realpath(__DIR__.'/..');
if (! $base || ! file_exists($base.'/vendor/autoload.php')) {
    // Fallback: app root IS the docroot (public_html contains artisan)
    $base = __DIR__;
}

if (! file_exists($base.'/vendor/autoload.php') || ! file_exists($base.'/bootstrap/app.php')) {
    http_response_code(500);
    exit("Laravel base not found. Checked: {$base}");
}

require $base.'/vendor/autoload.php';

/** @var Application $app */
$app = require_once $base.'/bootstrap/app.php';

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

header('Content-Type: text/plain; charset=utf-8');

// Boot console kernel so facades + Artisan work (fixes "facade root has not been set")
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

try {
    if ($action === 'diag') {
        echo 'PHP Version: '.PHP_VERSION."\n";
        echo 'Loaded Extensions: '.implode(', ', get_loaded_extensions())."\n";
        echo 'APP_ENV: '.env('APP_ENV')."\n";
        $rawKey = (string) config('app.key');
        if (empty($rawKey)) {
            echo "APP_KEY: MISSING!\n";
        } elseif (! str_starts_with($rawKey, 'base64:')) {
            echo "APP_KEY: INVALID! Missing 'base64:' prefix. Current value starts with: ".substr($rawKey, 0, 10)."...\n";
        } else {
            $decoded = base64_decode(substr($rawKey, 7), true);
            if ($decoded === false || strlen($decoded) !== 32) {
                echo 'APP_KEY: INVALID LENGTH! Expected 32 decoded bytes, got '.(is_string($decoded) ? strlen($decoded) : 'invalid base64')."\n";
            } else {
                echo "APP_KEY: VALID (32 bytes AES-256)\n";
            }
        }
        echo 'Vite manifest exists: '.(file_exists($base.'/public/build/manifest.json') ? 'YES' : 'NO (MISSING!)')."\n";
        echo 'Storage writable: '.(is_writable($base.'/storage') ? 'YES' : 'NO')."\n";
        try {
            echo 'DB Connection: '.DB::connection()->getDatabaseName()."\n";
        } catch (Throwable $e) {
            echo 'DB Error: '.$e->getMessage()."\n";
        }

        try {
            echo "Testing GET / ...\n";
            $req = Request::create('/', 'GET');
            $res = $app->handle($req);
            echo 'Status Code: '.$res->getStatusCode()."\n";
            if (isset($res->exception) && $res->exception) {
                echo 'CAUGHT EXCEPTION: '.get_class($res->exception).': '.$res->exception->getMessage()."\n";
                echo 'File: '.$res->exception->getFile().':'.$res->exception->getLine()."\n";
                echo "Trace:\n".$res->exception->getTraceAsString()."\n";
            } else {
                echo "Response:\n".substr($res->getContent(), 0, 1000)."\n";
            }
        } catch (Throwable $e) {
            echo "EXCEPTION OCCURRED:\n";
            echo get_class($e).': '.$e->getMessage()."\n";
            echo 'At '.$e->getFile().':'.$e->getLine()."\n\n";
            echo "Stack trace:\n".$e->getTraceAsString()."\n";
        }

        return;
    }

    if ($action === 'clear') {
        foreach (['optimize:clear', 'view:clear', 'config:clear', 'route:clear'] as $cmd) {
            try {
                echo "> php artisan {$cmd}\n";
                Artisan::call($cmd);
                echo Artisan::output()."\n";
            } catch (Throwable $e) {
                echo "{$cmd} FAILED: {$e->getMessage()}\n";
            }
        }
        echo "\nCACHE CLEARED. DELETE THIS FILE NOW via File Manager.\n";

        return;
    }

    if ($action === 'status') {
        Artisan::call('migrate:status');
        echo Artisan::output();

        return;
    }

    // default: migrate + clear (webapp + DB deploys)
    echo "Migrating...\n";
    Artisan::call('migrate', ['--force' => true]);
    echo Artisan::output()."\n";

    foreach (['optimize:clear', 'config:clear', 'route:clear', 'view:clear'] as $cmd) {
        try {
            Artisan::call($cmd);
            echo "{$cmd}: ".trim(Artisan::output())."\n";
        } catch (Throwable $e) {
            echo "{$cmd} FAILED: {$e->getMessage()}\n";
        }
    }

    echo "\n--- schema checks ---\n";
    echo 'contacts table: '.(Schema::hasTable('contacts') ? 'OK' : 'MISSING!')."\n";
    echo 'lendings table: '.(Schema::hasTable('lendings') ? 'OK' : 'MISSING!')."\n";
    echo 'debts.contact_id: '.(Schema::hasColumn('debts', 'contact_id') ? 'OK' : 'MISSING!')."\n";
    echo 'transactions.lending_id: '.(Schema::hasColumn('transactions', 'lending_id') ? 'OK' : 'MISSING!')."\n";

    echo "\n--- status (lending / contact / debt) ---\n";
    Artisan::call('migrate:status');
    foreach (explode("\n", Artisan::output()) as $line) {
        if (
            stripos($line, 'lending') !== false ||
            stripos($line, 'contact') !== false ||
            stripos($line, 'debt') !== false ||
            stripos($line, 'Migration') !== false
        ) {
            echo $line."\n";
        }
    }
    echo "\nDONE. DELETE THIS FILE NOW.\n";
} catch (Throwable $e) {
    http_response_code(500);
    echo 'FAILED: '.$e->getMessage()."\n".$e->getTraceAsString();
}
