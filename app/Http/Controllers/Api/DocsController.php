<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\OpenApi\OpenApiSpecBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\File;
use Symfony\Component\Yaml\Yaml;

class DocsController extends Controller
{
    /**
     * Render the interactive Swagger UI.
     */
    public function ui(): Response
    {
        $appName = config('app.name', 'ZoraFund');
        $specUrl = url('/docs/openapi.json');

        $html = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{$appName} - API Documentation</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui.css" />
  <link rel="icon" type="image/png" href="https://unpkg.com/swagger-ui-dist@5.11.0/favicon-32x32.png" sizes="32x32" />
  <link rel="icon" type="image/png" href="https://unpkg.com/swagger-ui-dist@5.11.0/favicon-16x16.png" sizes="16x16" />
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0f172a;
      color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    .topbar {
      display: none !important;
    }
    .custom-header {
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
      border-bottom: 1px solid #334155;
      padding: 16px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .custom-header h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: #38bdf8;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .custom-header .links {
      display: flex;
      gap: 12px;
    }
    .custom-header a {
      color: #94a3b8;
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: 6px;
      background: #1e293b;
      border: 1px solid #475569;
      transition: all 0.2s ease;
    }
    .custom-header a:hover {
      color: #f8fafc;
      border-color: #38bdf8;
      background: #334155;
    }
    .swagger-ui {
      max-width: 1280px;
      margin: 0 auto;
      padding: 24px;
    }
    .swagger-ui .info {
      margin: 20px 0;
    }
    .swagger-ui .info .title {
      color: #0f172a;
    }
  </style>
</head>
<body>
  <div class="custom-header">
    <h1>
      <span>⚡</span> {$appName} REST API (v1)
    </h1>
    <div class="links">
      <a href="/docs/openapi.json" target="_blank">Download JSON</a>
      <a href="/docs/openapi.yaml" target="_blank">Download YAML</a>
      <a href="/api/ping" target="_blank">Health Ping</a>
    </div>
  </div>

  <div id="swagger-ui"></div>

  <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-bundle.js"></script>
  <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = function() {
      window.ui = SwaggerUIBundle({
        url: "{$specUrl}",
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        plugins: [
          SwaggerUIBundle.plugins.DownloadUrl
        ],
        layout: "BaseLayout",
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
        defaultModelsExpandDepth: 1,
        defaultModelExpandDepth: 1
      });
    };
  </script>
</body>
</html>
HTML;

        return response($html, 200, ['Content-Type' => 'text/html; charset=utf-8']);
    }

    /**
     * Serve OpenAPI 3.1 specification as JSON.
     */
    public function json(OpenApiSpecBuilder $builder): JsonResponse
    {
        $filePath = public_path('docs/openapi.json');

        if (File::exists($filePath)) {
            $spec = json_decode(File::get($filePath), true);
        } else {
            $spec = $builder->build();
        }

        return response()->json($spec, 200, [
            'Access-Control-Allow-Origin' => '*',
            'Access-Control-Allow-Methods' => 'GET, OPTIONS',
            'Cache-Control' => 'no-cache, private',
        ]);
    }

    /**
     * Serve OpenAPI 3.1 specification as YAML.
     */
    public function yaml(OpenApiSpecBuilder $builder): Response
    {
        $filePath = public_path('docs/openapi.yaml');

        if (File::exists($filePath)) {
            $yaml = File::get($filePath);
        } else {
            $spec = $builder->build();
            $yaml = Yaml::dump($spec, 10, 2, Yaml::DUMP_EMPTY_ARRAY_AS_SEQUENCE);
        }

        return response($yaml, 200, [
            'Content-Type' => 'text/yaml; charset=utf-8',
            'Access-Control-Allow-Origin' => '*',
            'Access-Control-Allow-Methods' => 'GET, OPTIONS',
            'Cache-Control' => 'no-cache, private',
        ]);
    }
}
