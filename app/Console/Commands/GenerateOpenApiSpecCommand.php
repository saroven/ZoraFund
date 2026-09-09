<?php

namespace App\Console\Commands;

use App\Services\OpenApi\OpenApiSpecBuilder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Symfony\Component\Yaml\Yaml;

class GenerateOpenApiSpecCommand extends Command
{
    protected $signature = 'api:openapi
                            {--check : Check if all registered api/v1 routes are covered by the OpenAPI spec}
                            {--format=all : Output format: json, yaml, or all}';

    protected $description = 'Generate and validate OpenAPI 3.1 specification for ZoraFund mobile REST API';

    public function handle(OpenApiSpecBuilder $builder): int
    {
        $this->info('Building OpenAPI 3.1 specification for ZoraFund API...');
        $spec = $builder->build();

        // 1. Check route coverage
        $missingRoutes = $this->findMissingRoutes($spec);

        if (! empty($missingRoutes)) {
            $this->error('OpenAPI specification is missing documentation for the following registered routes:');
            foreach ($missingRoutes as $missing) {
                $this->line("  - [{$missing['method']}] {$missing['uri']}");
            }

            if ($this->option('check')) {
                return self::FAILURE;
            }
        } else {
            $this->info('✓ 100% of registered API v1 routes are covered in the OpenAPI specification.');
        }

        if ($this->option('check')) {
            $this->info('✓ OpenAPI specification check passed.');

            return self::SUCCESS;
        }

        // 2. Write out files to public/docs
        $outputDir = public_path('docs');
        if (! File::isDirectory($outputDir)) {
            File::makeDirectory($outputDir, 0755, true);
        }

        $format = strtolower($this->option('format') ?: 'all');

        if (in_array($format, ['json', 'all'])) {
            $jsonPath = $outputDir.'/openapi.json';
            File::put($jsonPath, json_encode($spec, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
            $this->info("✓ Generated: {$jsonPath}");
        }

        if (in_array($format, ['yaml', 'all'])) {
            $yamlPath = $outputDir.'/openapi.yaml';
            $yamlContent = Yaml::dump($spec, 10, 2, Yaml::DUMP_EMPTY_ARRAY_AS_SEQUENCE);
            File::put($yamlPath, $yamlContent);
            $this->info("✓ Generated: {$yamlPath}");
        }

        $this->info('OpenAPI specification successfully generated!');

        return self::SUCCESS;
    }

    /**
     * Compare registered Laravel routes with documented OpenAPI paths.
     */
    protected function findMissingRoutes(array $spec): array
    {
        $documentedPaths = array_keys($spec['paths'] ?? []);
        $missing = [];

        foreach (Route::getRoutes() as $route) {
            $uri = '/'.ltrim($route->uri(), '/');

            // Only inspect api/v1/* routes
            if (! str_starts_with($uri, '/api/v1/')) {
                continue;
            }

            // Exclude fallback or documentation routes
            if (str_contains($uri, 'docs')) {
                continue;
            }

            $methods = array_diff($route->methods(), ['HEAD']);

            // Find matching path in documented paths
            if (! in_array($uri, $documentedPaths, true)) {
                foreach ($methods as $method) {
                    $missing[] = [
                        'method' => $method,
                        'uri' => $uri,
                    ];
                }

                continue;
            }

            // Check if HTTP method is documented for this path
            $pathDefinition = $spec['paths'][$uri] ?? [];
            foreach ($methods as $method) {
                $lowerMethod = strtolower($method);
                if (! isset($pathDefinition[$lowerMethod])) {
                    $missing[] = [
                        'method' => $method,
                        'uri' => $uri,
                    ];
                }
            }
        }

        return $missing;
    }
}
