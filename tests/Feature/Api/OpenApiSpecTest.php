<?php

namespace Tests\Feature\Api;

use App\Services\OpenApi\OpenApiSpecBuilder;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Yaml\Yaml;
use Tests\TestCase;

#[Group('openapi')]
class OpenApiSpecTest extends TestCase
{
    public function test_openapi_json_is_accessible_and_valid_3_1_0(): void
    {
        $response = $this->getJson('/docs/openapi.json');

        $response->assertStatus(200)
            ->assertHeader('Access-Control-Allow-Origin', '*')
            ->assertJson([
                'openapi' => '3.1.0',
                'info' => [
                    'title' => 'ZoraFund Mobile API',
                    'version' => '1.1.1',
                ],
            ]);

        $this->assertArrayHasKey('paths', $response->json());
        $this->assertArrayHasKey('components', $response->json());
        $this->assertArrayHasKey('bearerAuth', $response->json('components.securitySchemes'));
    }

    public function test_openapi_yaml_is_accessible_and_valid(): void
    {
        $response = $this->get('/docs/openapi.yaml');

        $response->assertStatus(200)
            ->assertHeader('Access-Control-Allow-Origin', '*');

        $content = $response->getContent();
        $this->assertStringContainsString('openapi: 3.1.0', $content);

        // Verify Yaml parses cleanly
        $parsed = Yaml::parse($content);
        $this->assertIsArray($parsed);
        $this->assertSame('3.1.0', $parsed['openapi']);
    }

    public function test_swagger_ui_html_renders_successfully(): void
    {
        $response = $this->get('/docs/api');

        $response->assertStatus(200)
            ->assertHeader('Content-Type', 'text/html; charset=utf-8');

        $html = $response->getContent();
        $this->assertStringContainsString('SwaggerUIBundle', $html);
        $this->assertStringContainsString(config('app.name').' REST API (v1)', $html);
        $this->assertStringContainsString('/docs/openapi.json', $html);
    }

    public function test_artisan_command_generates_and_validates_spec(): void
    {
        $this->artisan('api:openapi', ['--check' => true])
            ->assertSuccessful()
            ->expectsOutputToContain('100% of registered API v1 routes are covered');

        $this->artisan('api:openapi', ['--format' => 'all'])
            ->assertSuccessful();

        $this->assertFileExists(public_path('docs/openapi.json'));
        $this->assertFileExists(public_path('docs/openapi.yaml'));
    }

    public function test_all_registered_api_v1_routes_have_openapi_parity(): void
    {
        $builder = app(OpenApiSpecBuilder::class);
        $spec = $builder->build();
        $documentedPaths = array_keys($spec['paths']);

        $missing = [];

        foreach (Route::getRoutes() as $route) {
            $uri = '/'.ltrim($route->uri(), '/');

            if (! str_starts_with($uri, '/api/v1/')) {
                continue;
            }

            if (str_contains($uri, 'docs')) {
                continue;
            }

            $methods = array_diff($route->methods(), ['HEAD']);

            if (! in_array($uri, $documentedPaths, true)) {
                $missing[] = "Missing path: {$uri}";

                continue;
            }

            $pathItem = $spec['paths'][$uri];
            foreach ($methods as $method) {
                $lower = strtolower($method);
                if (! isset($pathItem[$lower])) {
                    $missing[] = "Missing method [{$method}] on path: {$uri}";
                } else {
                    $operation = $pathItem[$lower];
                    $this->assertNotEmpty($operation['operationId'], "Operation ID missing on [{$method}] {$uri}");
                    $this->assertNotEmpty($operation['tags'], "Tags missing on [{$method}] {$uri}");
                    $this->assertNotEmpty($operation['responses'], "Responses missing on [{$method}] {$uri}");
                }
            }
        }

        $this->assertEmpty($missing, 'Route parity failures: '.implode("\n", $missing));
    }

    public function test_offline_sync_and_idempotency_schemas_are_present(): void
    {
        $response = $this->getJson('/docs/openapi.json');

        $schemas = $response->json('components.schemas');
        $this->assertArrayHasKey('SyncDeltaResponse', $schemas);
        $this->assertArrayHasKey('BatchSyncRequest', $schemas);
        $this->assertArrayHasKey('BatchSyncResponse', $schemas);
        $this->assertArrayHasKey('IdempotencyKey', $response->json('components.parameters'));

        // Verify SyncDeltaResponse properties
        $syncDeltaProps = $schemas['SyncDeltaResponse']['properties']['data']['properties'];
        $this->assertArrayHasKey('server_timestamp', $syncDeltaProps);
        $this->assertArrayHasKey('accounts', $syncDeltaProps);
        $this->assertArrayHasKey('transactions', $syncDeltaProps);
        $this->assertArrayHasKey('categories', $syncDeltaProps);
        $this->assertArrayHasKey('budgets', $syncDeltaProps);
        $this->assertArrayHasKey('goals', $syncDeltaProps);
        $this->assertArrayHasKey('deleted_ids', $syncDeltaProps);
    }
}
