<?php
// ══════════════════════════════════════════════════════════════════════════════
// MASTER cPanel REPAIR SCRIPT — ZoraFund (Laravel 13) — NO TERMINAL NEEDED
// ══════════════════════════════════════════════════════════════════════════════
// YOUR LAYOUT (subdomain expense.faruqe.app, user airbridg):
//   project root : /home/airbridg/expense.faruqe.app/   (artisan lives here)
//   web root     : /home/airbridg/expense.faruqe.app/public  (docroot should
//                  point here: cPanel → Domains → expense.faruqe.app →
//                  document root → .../expense.faruqe.app/public)
//   this file    : /home/airbridg/expense.faruqe.app/public/cpanel-fix.php
//   URLs, e.g.   : https://expense.faruqe.app/cpanel-fix.php?secret=SECRET&a=audit
// 1. Upload this file to your hosting:
//      - BEST: inside public_html/public/ next to index.php  (if your
//        domain's document root already points to .../public)
//      - ALSO OK: inside public_html/ (project root) — the script detects
//        a wrong document root and can install a usein' fix for you.
// 2. Visit in your browser (replace SECRET below + your domain):
//      https://yourdomain.com/cpanel-fix.php?secret=SECRET&a=audit
// 3. Click "Run full fix", then optional: Migrate, Optimize.
// 4. ★ DELETE THIS FILE via File Manager when done. Leaving it = full
//      control of your app to anyone who guesses the URL. ★
//
// URL actions (append &migrate=1 / &optimize=1 / &harden=1 as needed):
//   a=audit    read-only health report (default)
//   a=fix      permissions + folders + .env + APP_KEY + sqlite + storage
//              link + delete public/hot + clear all caches
//   a=migrate  php artisan migrate --force  (DB tables, safe to re-run)
//   a=optimize config:cache + route:cache + view:cache (production speedup)
//   a=up       php artisan up (bring app out of maintenance mode)
//   a=docroot  install project-root .htaccess that routes everything into
//              public/ + blocks .env/vendor/storage (only if your domain
//              points at the project root instead of public/)
//   a=env      form to set APP_URL + DB credentials in .env (no editor needed)
//
// Full one-click example:
//   cpanel-fix.php?secret=SECRET&a=fix&migrate=1&optimize=1&harden=1
// ══════════════════════════════════════════════════════════════════════════════

declare(strict_types=1);

// ── CHANGE THIS to a long random string before uploading ─────────────────────
const CPANEL_FIX_SECRET = 'c7ae0fb1c05325f55a2e9a61aa647735';

if (($_GET['secret'] ?? '') !== CPANEL_FIX_SECRET) {
    http_response_code(403);
    exit('Forbidden');
}

header('X-Robots-Tag: noindex, nofollow');
set_time_limit(300);
error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('display_errors', '0');

// ── Resolve paths ────────────────────────────────────────────────────────────
$SELF_DIR = __DIR__;
if (file_exists($SELF_DIR . '/../vendor/autoload.php')) {
    $BASE   = realpath($SELF_DIR . '/..');   // script lives in public/
    $PUBLIC = $SELF_DIR;
} else {
    $BASE   = $SELF_DIR;                     // script lives in project root
    $PUBLIC = $SELF_DIR . '/public';
}
$DOCROOT = isset($_SERVER['DOCUMENT_ROOT']) ? realpath($_SERVER['DOCUMENT_ROOT']) : false;

// ── Tiny report helpers ──────────────────────────────────────────────────────
$LOG = [];
function log_line(string $status, string $msg): void
{
    global $LOG;
    $LOG[] = [$status, $msg]; // ok | warn | fail | info | head
}
function h(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
}
function url(array $params): string
{
    $params['secret'] = CPANEL_FIX_SECRET;
    return '?' . http_build_query($params);
}

// ── Filesystem helpers ───────────────────────────────────────────────────────
function ensure_dir(string $dir): bool
{
    if (is_dir($dir)) {
        return true;
    }
    return @mkdir($dir, 0775, true);
}

/** Recursively chmod dirs/files. Returns [changed, failed[]]. */
function rchmod(string $root, int $dirMode, int $fileMode): array
{
    $changed = 0;
    $failed  = [];
    if (! is_dir($root)) {
        return [$changed, ["missing dir: {$root}"]];
    }
    $it = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS | FilesystemIterator::CURRENT_AS_SELF),
        RecursiveIteratorIterator::SELF_FIRST
    );
    foreach ($it as $item) {
        if ($item->isLink()) {
            continue;
        }
        $p = $item->getPathname();
        $ok = $item->isDir() ? @chmod($p, $dirMode) : @chmod($p, $fileMode);
        if ($ok) {
            $changed++;
        } elseif (count($failed) < 10) {
            $failed[] = $p;
        }
    }
    // root itself
    if (@chmod($root, $dirMode)) {
        $changed++;
    }
    return [$changed, $failed];
}

function is_really_writable(string $dir): bool
{
    if (! is_dir($dir)) {
        return false;
    }
    $f = $dir . '/.writetest_' . getmypid();
    $ok = @file_put_contents($f, '1') !== false;
    if ($ok) {
        @unlink($f);
    }
    return $ok;
}

/** Make dir writable: 0775/0664 first, escalate to 0777/0666 only if needed. */
function ensure_writable(string $dir): string
{
    if (! is_dir($dir)) {
        return 'missing';
    }
    if (is_really_writable($dir)) {
        return 'already';
    }
    rchmod($dir, 0775, 0664);
    if (is_really_writable($dir)) {
        return 'fixed-0775';
    }
    rchmod($dir, 0777, 0666);
    if (is_really_writable($dir)) {
        return 'fixed-0777-WARN';
    }
    return 'STILL-READONLY';
}

function backup_file(string $path): ?string
{
    if (! is_file($path)) {
        return null;
    }
    $bak = $path . '.backup-' . date('Ymd-His');
    return @copy($path, $bak) ? $bak : null;
}

/** Minimal .env reader (KEY=VALUE, honours quotes, skips comments). */
function read_env(string $path): array
{
    $out = [];
    if (! is_file($path)) {
        return $out;
    }
    foreach (file($path, FILE_IGNORE_NEW_LINES) as $line) {
        if (! preg_match('/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/', $line, $m)) {
            continue;
        }
        $v = trim($m[2]);
        if (strlen($v) >= 2 && (($v[0] === '"' && substr($v, -1) === '"') || ($v[0] === "'" && substr($v, -1) === "'"))) {
            $v = stripcslashes(substr($v, 1, -1));
        }
        $out[$m[1]] = $v;
    }
    return $out;
}

function env_quote(string $v): string
{
    if ($v === '' || preg_match('/[\s#\'"`$\\\\]/', $v)) {
        return '"' . addcslashes($v, '"\\') . '"';
    }
    return $v;
}

/** Update .env keys in place (preserves comments/order), appends missing. */
function write_env(string $path, array $updates): void
{
    $lines = is_file($path) ? file($path, FILE_IGNORE_NEW_LINES) : [];
    $done  = [];
    foreach ($lines as $i => $line) {
        if (preg_match('/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/', $line, $m) && array_key_exists($m[1], $updates)) {
            $lines[$i] = $m[1] . '=' . env_quote((string) $updates[$m[1]]);
            $done[$m[1]] = true;
        }
    }
    foreach ($updates as $k => $v) {
        if (! isset($done[$k])) {
            $lines[] = $k . '=' . env_quote((string) $v);
        }
    }
    file_put_contents($path, implode("\n", $lines) . "\n");
}

/** Boot Laravel (console kernel) so Artisan facades work. Returns app or null. */
function boot_laravel(string $base)
{
    if (! file_exists($base . '/vendor/autoload.php') || ! file_exists($base . '/bootstrap/app.php')) {
        return null;
    }
    try {
        require_once $base . '/vendor/autoload.php';
        $app = require $base . '/bootstrap/app.php';
        $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
        return $app;
    } catch (Throwable $e) {
        log_line('fail', 'Laravel boot failed: ' . $e->getMessage());
        return null;
    }
}

function artisan_run(string $cmd, array $args = []): string
{
    try {
        Illuminate\Support\Facades\Artisan::call($cmd, $args);
        $out = trim(Illuminate\Support\Facades\Artisan::output());
        log_line('ok', 'artisan ' . $cmd . ($out !== '' ? ' → ' . $out : ' → done'));
        return $out;
    } catch (Throwable $e) {
        log_line('fail', 'artisan ' . $cmd . ' FAILED: ' . $e->getMessage());
        return '';
    }
}

// ── AUDIT ────────────────────────────────────────────────────────────────────
function do_audit(string $base, string $public, $docroot): void
{
    log_line('head', 'Server');
    $phpOk = version_compare(PHP_VERSION, '8.3.0', '>=');
    log_line($phpOk ? 'ok' : 'fail', 'PHP ' . PHP_VERSION . ($phpOk ? ' (≥ 8.3 OK — if cPanel shows lower, change it in MultiPHP Manager)' : ' — TOO OLD, Laravel 13 needs ≥ 8.3. Change in cPanel → MultiPHP Manager'));
    log_line('info', 'Document root: ' . ($docroot ?: '(unknown)') . ' | project: ' . $base);

    $required = ['mbstring', 'openssl', 'pdo', 'tokenizer', 'xml', 'ctype', 'json', 'fileinfo', 'curl'];
    $missing  = [];
    foreach ($required as $ext) {
        if (! extension_loaded($ext)) {
            $missing[] = $ext;
        }
    }
    $optional = ['pdo_mysql' => 'needed for MySQL', 'pdo_sqlite' => 'needed for SQLite', 'zip' => 'needed for composer/exports', 'gd' => 'image handling', 'intl' => 'localisation'];
    $missingOpt = [];
    foreach ($optional as $ext => $why) {
        if (! extension_loaded($ext)) {
            $missingOpt[] = $ext . " ({$why})";
        }
    }
    log_line(empty($missing) ? 'ok' : 'fail', 'Required extensions: ' . (empty($missing) ? 'all present (' . implode(', ', $required) . ')' : 'MISSING: ' . implode(', ', $missing) . ' — enable in cPanel → PHP Extensions'));
    if ($missingOpt) {
        log_line('warn', 'Optional missing: ' . implode(', ', $missingOpt));
    }
    foreach (['symlink', 'chmod', 'mkdir'] as $fn) {
        log_line(function_exists($fn) ? 'ok' : 'fail', "function {$fn}(): " . (function_exists($fn) ? 'available' : 'DISABLED — storage:link / permission fix may need manual steps'));
    }

    log_line('head', 'Project files');
    log_line(file_exists($base . '/vendor/autoload.php') ? 'ok' : 'fail', 'vendor/autoload.php ' . (file_exists($base . '/vendor/autoload.php') ? 'present' : 'MISSING — you uploaded without vendor/ (it is git-ignored). Re-upload vendor/ via FTP/File Manager; there is no other fix without SSH/composer'));
    log_line(file_exists($base . '/bootstrap/app.php') ? 'ok' : 'fail', 'bootstrap/app.php ' . (file_exists($base . '/bootstrap/app.php') ? 'present' : 'MISSING — incomplete upload, re-upload project files'));
    log_line(file_exists($base . '/.env') ? 'ok' : 'warn', '.env ' . (file_exists($base . '/.env') ? 'exists' : 'missing (safe — the fix creates it from .env.example)'));
    log_line(file_exists($base . '/.env.example') ? 'ok' : 'fail', '.env.example ' . (file_exists($base . '/.env.example') ? 'exists' : 'MISSING — re-upload project files'));

    $env = read_env($base . '/.env');
    if ($env) {
        log_line(! empty($env['APP_KEY']) ? 'ok' : 'fail', 'APP_KEY ' . (! empty($env['APP_KEY']) ? 'is set' : 'is EMPTY — site will 500. The fix generates one'));
        log_line('info', 'APP_ENV=' . ($env['APP_ENV'] ?? '?') . ' APP_DEBUG=' . ($env['APP_DEBUG'] ?? '?') . ' APP_URL=' . ($env['APP_URL'] ?? '?'));
        log_line('info', 'DB_CONNECTION=' . ($env['DB_CONNECTION'] ?? '?') . (($env['DB_CONNECTION'] ?? '') === 'mysql' ? " DB_HOST=" . ($env['DB_HOST'] ?? '?') . " DB_DATABASE=" . ($env['DB_DATABASE'] ?? '?') : ''));
        if (($env['APP_DEBUG'] ?? '') === 'true' && ($env['APP_ENV'] ?? '') === 'production') {
            log_line('warn', 'APP_DEBUG=true on production exposes stack traces — run fix with &harden=1');
        }
    }

    if (is_file($public . '/hot')) {
        log_line('fail', 'public/hot EXISTS (leftover of `npm run dev`) — Laravel will try to reach your local Vite server and assets break. The fix deletes it');
    } else {
        $manifest = file_exists($public . '/build/manifest.json') || file_exists($public . '/build/.vite/manifest.json');
        log_line($manifest ? 'ok' : 'warn', 'public/build ' . ($manifest ? 'manifest found (frontend compiled)' : 'has no manifest — if styles/JS are missing, run `npm run build` locally and re-upload public/build/'));
    }

    $link = $public . '/storage';
    if (is_link($link)) {
        log_line('ok', 'public/storage symlink → ' . (string) @readlink($link));
    } elseif (is_dir($link)) {
        log_line('warn', 'public/storage is a real directory, not a symlink — may hold stale files; the fix replaces it with a proper link');
    } else {
        log_line('warn', 'public/storage missing — uploaded images/files will 404 until linked (the fix creates it)');
    }

    log_line('head', 'Permissions (must be writable by PHP)');
    foreach (['storage', 'storage/app/public', 'storage/framework/views', 'storage/framework/sessions', 'storage/framework/cache', 'storage/logs', 'bootstrap/cache', 'database'] as $rel) {
        $p = $base . '/' . $rel;
        if (! file_exists($p)) {
            log_line('warn', $rel . ': missing (the fix creates it)');
        } else {
            log_line(is_really_writable($p) ? 'ok' : 'fail', $rel . ': ' . (is_really_writable($p) ? 'writable' : 'NOT WRITABLE — 500 errors / blank pages come from here'));
        }
    }
    if (($env['DB_CONNECTION'] ?? 'sqlite') === 'sqlite') {
        $db = $env['DB_DATABASE'] ?? ($base . '/database/database.sqlite');
        if ($db !== ':memory:' && ! str_starts_with((string) $db, '/') && ! preg_match('/^[A-Za-z]:/', (string) $db)) {
            $db = $base . '/' . $db;
        }
        log_line(is_file($db ?? '') ? 'ok' : 'warn', 'sqlite file: ' . ($db ?? '?') . (is_file($db ?? '') ? ' exists' : ' missing (the fix creates an empty file, then migrate fills it)'));
    }

    log_line('head', 'Security');
    if ($docroot && realpath($base) === $docroot && is_dir($base . '/public')) {
        log_line('fail', 'DOCUMENT ROOT IS THE PROJECT ROOT — https://yourdomain/.env may be downloadable! Best fix: cPanel → Domains → set document root to .../public. Quick fix: run action "docroot" (rewrites into public/ + blocks .env/vendor/storage)');
    } else {
        log_line('ok', 'Document root looks separated from project root (or could not be determined — still delete this script when done)');
    }
    $mm = $base . '/storage/framework/maintenance.php';
    log_line(is_file($mm) ? 'warn' : 'ok', is_file($mm) ? 'App is in MAINTENANCE MODE (503). Run action "up" after fixing' : 'Not in maintenance mode');
    log_line('warn', 'This script ITSELF is reachable from the web — DELETE it via File Manager when finished');
}

// ── FIX ──────────────────────────────────────────────────────────────────────
function do_fix(string $base, string $public): void
{
    log_line('head', '1/7 Folders');
    foreach (['storage/app/public', 'storage/framework/cache', 'storage/framework/sessions', 'storage/framework/views', 'storage/logs', 'bootstrap/cache', 'database'] as $rel) {
        $ok = ensure_dir($base . '/' . $rel);
        log_line($ok ? 'ok' : 'fail', ($ok ? 'ensured ' : 'CANNOT CREATE ') . $rel . ($ok ? '' : ' — create it manually in File Manager'));
    }

    log_line('head', '2/7 Dev leftovers');
    if (is_file($public . '/hot') && @unlink($public . '/hot')) {
        log_line('ok', 'deleted public/hot (Vite dev marker) — production now uses public/build/');
    } elseif (is_file($public . '/hot')) {
        log_line('fail', 'cannot delete public/hot — delete it manually in File Manager');
    } else {
        log_line('ok', 'no public/hot file');
    }

    log_line('head', '3/7 Permissions');
    foreach (['storage', 'bootstrap/cache', 'database'] as $rel) {
        $res = ensure_writable($base . '/' . $rel);
        log_line($res === 'STILL-READONLY' ? 'fail' : ($res === 'fixed-0777-WARN' ? 'warn' : 'ok'), $rel . ': ' . $res . ($res === 'fixed-0777-WARN' ? ' (works, but 0777 is permissive — fine on typical shared hosting)' : ''));
    }

    log_line('head', '4/7 .env + APP_KEY');
    if (! is_file($base . '/.env')) {
        if (is_file($base . '/.env.example') && @copy($base . '/.env.example', $base . '/.env')) {
            log_line('ok', '.env created from .env.example');
        } else {
            log_line('fail', 'cannot create .env — copy .env.example to .env manually in File Manager');
            return;
        }
    }
    $bak = backup_file($base . '/.env');
    log_line('info', 'backed up .env → ' . ($bak ? basename((string) $bak) : 'BACKUP FAILED — continuing anyway'));
    $env = read_env($base . '/.env');
    $updates = [];
    if (empty($env['APP_KEY'])) {
        $updates['APP_KEY'] = 'base64:' . base64_encode(random_bytes(32));
        log_line('ok', 'generated new APP_KEY');
    } else {
        log_line('ok', 'APP_KEY already set (kept)');
    }
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($host !== '' && (($env['APP_URL'] ?? '') === '' || str_contains($env['APP_URL'] ?? '', 'localhost'))) {
        $proto = (! empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $updates['APP_URL'] = $proto . '://' . $host;
        log_line('ok', 'APP_URL set to ' . $updates['APP_URL']);
    }
    if (! empty($_GET['harden'])) {
        $updates['APP_ENV'] = 'production';
        $updates['APP_DEBUG'] = 'false';
        log_line('ok', 'hardened: APP_ENV=production, APP_DEBUG=false');
    }
    if ($updates) {
        write_env($base . '/.env', $updates);
    }
    @chmod($base . '/.env', 0600);
    if (! is_readable($base . '/.env')) {
        @chmod($base . '/.env', 0644);
    }

    log_line('head', '5/7 SQLite file + storage link');
    $env = read_env($base . '/.env');
    if (($env['DB_CONNECTION'] ?? 'sqlite') === 'sqlite') {
        $db = $env['DB_DATABASE'] ?? ($base . '/database/database.sqlite');
        if ($db !== ':memory:') {
            if (! str_starts_with((string) $db, '/') && ! preg_match('/^[A-Za-z]:/', (string) $db)) {
                $db = $base . '/' . ltrim((string) $db, '/');
            }
            if (! is_file($db)) {
                ensure_dir(dirname($db));
                @touch($db);
                log_line(is_file($db) ? 'ok' : 'fail', is_file($db) ? 'created sqlite file: ' . $db : 'CANNOT CREATE sqlite file — check database/ is writable');
            } else {
                log_line('ok', 'sqlite file exists');
            }
            if (is_file($db)) {
                @chmod($db, 0664);
                if (! is_writable($db)) {
                    @chmod($db, 0666);
                }
                log_line(is_writable($db) ? 'ok' : 'fail', is_writable($db) ? 'sqlite file writable' : 'sqlite file NOT WRITABLE — migrations will fail');
            }
        }
    } else {
        log_line('info', 'DB_CONNECTION=' . ($env['DB_CONNECTION'] ?? '?') . ' — make sure the database + user exist in cPanel → MySQL Databases and credentials are set (action "env" can write them)');
    }
    $link = $public . '/storage';
    $target = $base . '/storage/app/public';
    ensure_dir($target);
    if (is_link($link) || is_file($link)) {
        @unlink($link);
    }
    if (is_dir($link)) { // stale real dir (git/unzip artefact) — move aside
        @rename($link, $link . '-stale-' . date('Ymd-His'));
    }
    if (@symlink($target, $link)) {
        log_line('ok', 'public/storage symlink created');
    } else {
        log_line('warn', 'PHP symlink() failed (often disabled on shared hosting) — will retry via artisan storage:link below');
    }

    log_line('head', '6/7 Laravel caches');
    $app = boot_laravel($base);
    if ($app === null) {
        log_line('fail', 'Skipping artisan steps — upload vendor/ first, then re-run fix');
        return;
    }
    foreach (['config:clear', 'cache:clear', 'view:clear', 'route:clear', 'event:clear'] as $cmd) {
        artisan_run($cmd);
    }
    if (! is_link($link)) {
        artisan_run('storage:link');
        // Some hosts forbid symlinks entirely: last-resort check
        if (! is_link($link) && ! is_dir($link)) {
            log_line('warn', 'storage link still missing — ask host to enable symlinks, or copy storage/app/public/* into public/storage manually');
        }
    }
    try {
        artisan_run('package:discover');
    } catch (Throwable $e) {
        log_line('warn', 'package:discover: ' . $e->getMessage());
    }

    log_line('head', '7/7 Database + optimize (opt-in)');
    if (! empty($_GET['migrate'])) {
        artisan_run('migrate', ['--force' => true]);
        try {
            $cols = Illuminate\Support\Facades\Schema::getColumnListing('debts');
            log_line(in_array('next_payment_date', $cols) ? 'ok' : 'fail', 'debts columns: ' . implode(', ', $cols));
        } catch (Throwable $e) {
            log_line('fail', 'debts check: ' . $e->getMessage());
        }
    } else {
        log_line('info', 'migrations skipped — re-run with &migrate=1 to create/update tables');
    }
    if (! empty($_GET['optimize'])) {
        artisan_run('config:cache');
        artisan_run('route:cache');
        artisan_run('view:cache');
        artisan_run('event:cache');
    } else {
        log_line('info', 'optimize skipped — re-run with &optimize=1 for production caching (after .env is final!)');
    }

    log_line('head', 'Done');
    log_line('warn', 'DELETE this file (cpanel-fix.php) via File Manager now — it can rewrite your .env and run migrations');
}

// ── Route ────────────────────────────────────────────────────────────────────
$action = $_GET['a'] ?? 'audit';

if ($action === 'env' && ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $allowed = ['APP_URL', 'APP_DEBUG', 'DB_CONNECTION', 'DB_HOST', 'DB_PORT', 'DB_DATABASE', 'DB_USERNAME', 'DB_PASSWORD'];
    $updates = [];
    foreach ($allowed as $k) {
        if (isset($_POST[$k]) && $_POST[$k] !== '') {
            $updates[$k] = (string) $_POST[$k];
        }
    }
    if (($updates['DB_CONNECTION'] ?? '') === 'sqlite') {
        unset($updates['DB_HOST'], $updates['DB_PORT'], $updates['DB_USERNAME'], $updates['DB_PASSWORD']);
    }
    if ($updates) {
        backup_file($BASE . '/.env');
        if (! is_file($BASE . '/.env') && is_file($BASE . '/.env.example')) {
            @copy($BASE . '/.env.example', $BASE . '/.env');
        }
        write_env($BASE . '/.env', $updates);
        log_line('ok', 'saved to .env: ' . implode(', ', array_keys($updates)));
        if (boot_laravel($BASE) !== null) {
            artisan_run('config:clear');
        }
    } else {
        log_line('warn', 'nothing to save');
    }
    $action = 'env'; // fall through to form with message
} elseif ($action === 'fix') {
    do_fix($BASE, $PUBLIC);
} elseif ($action === 'migrate') {
    if (boot_laravel($BASE) !== null) {
        artisan_run('migrate', ['--force' => true]);
    } else {
        log_line('fail', 'Cannot migrate: vendor/ missing or Laravel broken');
    }
} elseif ($action === 'optimize') {
    if (boot_laravel($BASE) !== null) {
        foreach (['config:cache', 'route:cache', 'view:cache', 'event:cache'] as $cmd) {
            artisan_run($cmd);
        }
    } else {
        log_line('fail', 'Cannot optimize: vendor/ missing or Laravel broken');
    }
} elseif ($action === 'up') {
    if (boot_laravel($BASE) !== null) {
        artisan_run('up');
    }
} elseif ($action === 'docroot') {
    $ht = $BASE . '/.htaccess';
    $bak = is_file($ht) ? backup_file($ht) : null;
    $content = <<<'HT'
# Installed by cpanel-fix.php — DELETE cpanel-fix.php after use.
# Used when the domain's document root points at the PROJECT root
# instead of public/. Better fix: cPanel → Domains → document root → .../public
<IfModule mod_rewrite.c>
    RewriteEngine On
    # Block sensitive files
    RewriteRule ^(\.env(\..*)?|\.git.*|composer\.(json|lock)|package(-lock)?\.json|phpunit\.xml.*|artisan|.*\.sqlite.*)$ - [F,L]
    # Block direct access to internals
    RewriteRule ^(app|bootstrap|config|database|resources|routes|storage|tests|vendor)(/|$) - [F,L]
    # Send everything into public/
    RewriteCond %{REQUEST_URI} !^/public/
    RewriteRule ^(.*)$ public/$1 [L]
</IfModule>
<FilesMatch "^(\.env|composer\.(json|lock)|.*\.sqlite)$">
    Require all denied
</FilesMatch>
HT;
    if (@file_put_contents($ht, $content) !== false) {
        log_line('ok', 'installed project-root .htaccess (backup: ' . ($bak ? basename($bak) : 'none — no previous file') . ')');
        log_line('warn', 'Still recommended: point the domain document root to .../public in cPanel → Domains, then remove this .htaccess');
    } else {
        log_line('fail', 'cannot write ' . $ht . ' — create it manually in File Manager with the content shown in the script source');
    }
} else {
    do_audit($BASE, $PUBLIC, $DOCROOT);
}

$ENV_VIEW = read_env($BASE . '/.env');
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>cPanel fix — ZoraFund</title>
<style>
body{font-family:system-ui,Segoe UI,Roboto,sans-serif;max-width:960px;margin:24px auto;padding:0 16px;color:#1f2937}
.ok{color:#047857}.warn{color:#b45309}.fail{color:#b91c1c;font-weight:700}.info{color:#374151}
li{margin:3px 0}.head{font-weight:800;margin-top:18px;list-style:none;font-size:1.05em}
.btn{display:inline-block;margin:4px 6px 4px 0;padding:8px 14px;border-radius:8px;background:#111827;color:#fff;text-decoration:none}
.btn.alt{background:#374151}.btn.danger{background:#b91c1c}
.warnbox{border:2px solid #b91c1c;background:#fef2f2;padding:12px;border-radius:8px;margin:16px 0}
form label{display:block;margin:8px 0}input,select{padding:6px 8px;min-width:280px}
code{background:#f3f4f6;padding:1px 5px;border-radius:4px}
</style>
</head>
<body>
<h1>ZoraFund — cPanel repair</h1>
<div class="warnbox">⚠️ <b>Delete <code>cpanel-fix.php</code> via File Manager when you are done.</b> Anyone who can guess this URL can rewrite your <code>.env</code> and run migrations.</div>
<p>
<a class="btn" href="<?= h(url(['a' => 'audit'])) ?>">1 · Audit</a>
<a class="btn" href="<?= h(url(['a' => 'fix'])) ?>">2 · Run full fix</a>
<a class="btn alt" href="<?= h(url(['a' => 'fix', 'migrate' => 1])) ?>">Fix + migrate</a>
<a class="btn alt" href="<?= h(url(['a' => 'fix', 'migrate' => 1, 'optimize' => 1, 'harden' => 1])) ?>">Fix + migrate + optimize + harden</a>
<a class="btn alt" href="<?= h(url(['a' => 'migrate'])) ?>">Migrate only</a>
<a class="btn alt" href="<?= h(url(['a' => 'optimize'])) ?>">Optimize only</a>
<a class="btn alt" href="<?= h(url(['a' => 'up'])) ?>">Bring app up</a>
<a class="btn alt" href="<?= h(url(['a' => 'env'])) ?>">DB / URL settings</a>
<a class="btn danger" href="<?= h(url(['a' => 'docroot'])) ?>">Install root → public .htaccess</a>
</p>
<ul>
<?php foreach ($LOG as [$st, $msg]): ?>
  <li class="<?= h($st) ?>"><?= $st === 'head' ? '▸ ' . h($msg) : h($msg) ?></li>
<?php endforeach; ?>
<?php if (! $LOG): ?><li class="info">No output.</li><?php endif; ?>
</ul>

<?php if ($action === 'env'): ?>
<h2>.env settings</h2>
<form method="post" action="<?= h(url(['a' => 'env'])) ?>">
  <label>APP_URL <input name="APP_URL" value="<?= h($ENV_VIEW['APP_URL'] ?? '') ?>" placeholder="https://yourdomain.com"></label>
  <label>DB_CONNECTION
    <select name="DB_CONNECTION">
      <?php foreach (['sqlite', 'mysql'] as $o): ?>
      <option value="<?= $o ?>" <?= (($ENV_VIEW['DB_CONNECTION'] ?? 'sqlite') === $o) ? 'selected' : '' ?>><?= $o ?></option>
      <?php endforeach; ?>
    </select>
  </label>
  <label>DB_HOST <input name="DB_HOST" value="<?= h($ENV_VIEW['DB_HOST'] ?? '127.0.0.1') ?>"></label>
  <label>DB_PORT <input name="DB_PORT" value="<?= h($ENV_VIEW['DB_PORT'] ?? '3306') ?>"></label>
  <label>DB_DATABASE <input name="DB_DATABASE" value="<?= h($ENV_VIEW['DB_DATABASE'] ?? '') ?>" placeholder="cpaneluser_zorafund"></label>
  <label>DB_USERNAME <input name="DB_USERNAME" value="<?= h($ENV_VIEW['DB_USERNAME'] ?? '') ?>" placeholder="cpaneluser_dbuser"></label>
  <label>DB_PASSWORD <input name="DB_PASSWORD" value="" placeholder="(leave blank to keep current)" autocomplete="new-password"></label>
  <button class="btn" type="submit">Save to .env</button>
</form>
<p class="info">MySQL: create database + user in cPanel → MySQL® Databases, then enter them here. SQLite: choose sqlite and run Migrate.</p>
<?php endif; ?>

<h2>Usual cPanel checklist (if errors remain)</h2>
<ol>
<li>cPanel → MultiPHP Manager: domain uses <b>PHP ≥ 8.3</b> with extensions <code>mbstring openssl pdo fileinfo tokenizer xml ctype json curl</code> (+ <code>pdo_mysql</code> or <code>pdo_sqlite</code>).</li>
<li>Domain document root → <code>.../public</code>. If impossible, use the red <b>docroot</b> button above.</li>
<li>MySQL (if used): database + user created, user added to DB, credentials saved via <b>DB / URL settings</b>, then <b>Migrate only</b>.</li>
<li>Frontend blank without styles: run <code>npm run build</code> locally and re-upload <code>public/build/</code>.</li>
<li>Delete <code>cpanel-fix.php</code> (and <code>cpanel-migrate.php</code>) when the site works.</li>
</ol>
</body>
</html>
