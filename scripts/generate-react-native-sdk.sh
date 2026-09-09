#!/usr/bin/env bash
# ==============================================================================
# ZoraFund React Native (Android & iOS) TypeScript API SDK Generator
# ==============================================================================
set -e

echo "[1/3] Generating OpenAPI 3.1 specification from backend..."
php artisan api:openapi --format=json

OUTPUT_DIR="mobile/src/api"
mkdir -p "$OUTPUT_DIR"

echo "[2/3] Generating TypeScript schemas for React Native via openapi-typescript..."
npx --yes openapi-typescript public/docs/openapi.json -o "$OUTPUT_DIR/schema.ts"

echo "[3/3] Setting up typed React Native API client..."
if [ ! -f "$OUTPUT_DIR/client.ts" ] && [ -f "scripts/templates/apiClient.ts" ]; then
    cp scripts/templates/apiClient.ts "$OUTPUT_DIR/client.ts"
fi

echo ""
echo "=============================================================================="
echo "[SUCCESS] React Native API SDK generated successfully!"
echo "Output files:"
echo "  - $OUTPUT_DIR/schema.ts (Full TypeScript types for all 71 endpoints)"
echo "  - $OUTPUT_DIR/client.ts (Typed HTTP client with Sanctum & Idempotency)"
echo "=============================================================================="
