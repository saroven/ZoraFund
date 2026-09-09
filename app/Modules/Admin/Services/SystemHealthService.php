<?php

namespace App\Modules\Admin\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class SystemHealthService
{
    /**
     * Collect and return comprehensive system health and infrastructure telemetry.
     */
    public function getSystemHealthData(): array
    {
        return [
            'database' => $this->getDatabaseTelemetry(),
            'runtime' => $this->getRuntimeTelemetry(),
            'queue' => $this->getQueueTelemetry(),
            'storage' => $this->getStorageTelemetry(),
        ];
    }

    private function getDatabaseTelemetry(): array
    {
        $connectionName = config('database.default');
        $driver = config("database.connections.{$connectionName}.driver", 'unknown');
        $isConnected = false;
        $dbSize = 'N/A';
        $tableCount = 0;

        try {
            DB::connection()->getPdo();
            $isConnected = true;

            switch (strtolower($driver)) {
                case 'pgsql':
                    $sizeResult = DB::select("SELECT pg_size_pretty(pg_database_size(current_database())) as size_pretty");
                    if (! empty($sizeResult)) {
                        $dbSize = $sizeResult[0]->size_pretty ?? 'N/A';
                    }

                    $tableCountResult = DB::select("SELECT count(*) as count FROM information_schema.tables WHERE table_schema = 'public'");
                    if (! empty($tableCountResult)) {
                        $tableCount = (int) ($tableCountResult[0]->count ?? 0);
                    }
                    break;

                case 'mysql':
                case 'mariadb':
                    $databaseName = config("database.connections.{$connectionName}.database");
                    $sizeResult = DB::select("SELECT SUM(data_length + index_length) as size_bytes FROM information_schema.tables WHERE table_schema = ?", [$databaseName]);
                    if (! empty($sizeResult) && isset($sizeResult[0]->size_bytes)) {
                        $dbSize = $this->formatBytes((float) $sizeResult[0]->size_bytes);
                    }

                    $tableCountResult = DB::select("SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ?", [$databaseName]);
                    if (! empty($tableCountResult)) {
                        $tableCount = (int) ($tableCountResult[0]->count ?? 0);
                    }
                    break;

                case 'sqlite':
                    $dbPath = config("database.connections.{$connectionName}.database");
                    if ($dbPath === ':memory:' || empty($dbPath)) {
                        $pageSize = DB::select("PRAGMA page_size");
                        $pageCount = DB::select("PRAGMA page_count");
                        if (! empty($pageSize) && ! empty($pageCount)) {
                            $sizeInBytes = (float) (($pageSize[0]->page_size ?? 0) * ($pageCount[0]->page_count ?? 0));
                            $dbSize = $this->formatBytes($sizeInBytes).' (In-Memory)';
                        } else {
                            $dbSize = 'In-Memory';
                        }
                    } elseif (file_exists($dbPath)) {
                        $dbSize = $this->formatBytes((float) filesize($dbPath));
                    } else {
                        $dbSize = 'N/A';
                    }

                    $tableCountResult = DB::select("SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
                    if (! empty($tableCountResult)) {
                        $tableCount = (int) ($tableCountResult[0]->count ?? 0);
                    }
                    break;

                case 'sqlsrv':
                    $sizeResult = DB::select("SELECT SUM(size * 8 * 1024) as size_bytes FROM sys.database_files");
                    if (! empty($sizeResult) && isset($sizeResult[0]->size_bytes)) {
                        $dbSize = $this->formatBytes((float) $sizeResult[0]->size_bytes);
                    }

                    $tableCountResult = DB::select("SELECT COUNT(*) as count FROM information_schema.tables WHERE table_type = 'BASE TABLE'");
                    if (! empty($tableCountResult)) {
                        $tableCount = (int) ($tableCountResult[0]->count ?? 0);
                    }
                    break;

                default:
                    $dbSize = 'Unsupported DB Driver';
                    break;
            }
        } catch (\Throwable $e) {
            report($e);
            $isConnected = false;
        }

        return [
            'connection' => $connectionName,
            'driver' => strtoupper($driver),
            'status' => $isConnected ? 'connected' : 'disconnected',
            'dbSize' => $dbSize,
            'tableCount' => $tableCount,
        ];
    }

    private function getRuntimeTelemetry(): array
    {
        return [
            'phpVersion' => PHP_VERSION,
            'laravelVersion' => app()->version(),
            'environment' => app()->environment(),
            'debugMode' => config('app.debug'),
            'timezone' => config('app.timezone'),
            'memoryLimit' => ini_get('memory_limit') ?: 'N/A',
            'serverOs' => PHP_OS_FAMILY,
        ];
    }

    private function getQueueTelemetry(): array
    {
        $pendingJobs = 0;
        $failedJobs = 0;

        try {
            if (Schema::hasTable('jobs')) {
                $pendingJobs = DB::table('jobs')->count();
            }
            if (Schema::hasTable('failed_jobs')) {
                $failedJobs = DB::table('failed_jobs')->count();
            }
        } catch (\Throwable $e) {
            report($e);
        }

        return [
            'queueDriver' => config('queue.default'),
            'cacheDriver' => config('cache.default'),
            'sessionDriver' => config('session.driver'),
            'pendingJobs' => $pendingJobs,
            'failedJobs' => $failedJobs,
        ];
    }

    private function getStorageTelemetry(): array
    {
        $basePath = base_path();
        $freeSpaceBytes = @disk_free_space($basePath);
        $totalSpaceBytes = @disk_total_space($basePath);

        if ($freeSpaceBytes === false || $totalSpaceBytes === false || $totalSpaceBytes <= 0) {
            return [
                'freeSpaceFormatted' => 'N/A',
                'totalSpaceFormatted' => 'N/A',
                'usedSpaceFormatted' => 'N/A',
                'usedPercentage' => 0,
            ];
        }

        $usedSpaceBytes = $totalSpaceBytes - $freeSpaceBytes;
        $usedPercentage = round(($usedSpaceBytes / $totalSpaceBytes) * 100, 1);

        return [
            'freeSpaceFormatted' => $this->formatBytes($freeSpaceBytes),
            'totalSpaceFormatted' => $this->formatBytes($totalSpaceBytes),
            'usedSpaceFormatted' => $this->formatBytes($usedSpaceBytes),
            'usedPercentage' => $usedPercentage,
        ];
    }

    private function formatBytes(float $bytes, int $precision = 2): string
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);
        $bytes /= pow(1024, $pow);

        return round($bytes, $precision).' '.$units[$pow];
    }
}
