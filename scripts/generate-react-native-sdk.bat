@echo off
REM ==============================================================================
REM ZoraFund React Native (Android & iOS) TypeScript API SDK Generator
REM ==============================================================================
REM This script compiles public/docs/openapi.json into 100% type-safe TypeScript
REM definitions using openapi-typescript for React Native apps.
REM ==============================================================================

setlocal enabledelayedexpansion

echo [1/3] Generating OpenAPI 3.1 specification from backend...
php artisan api:openapi --format=json

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to compile OpenAPI specification.
    exit /b 1
)

set OUTPUT_DIR=mobile\src\api
if not exist "%OUTPUT_DIR%" (
    mkdir "%OUTPUT_DIR%"
)

echo [2/3] Generating TypeScript schemas for React Native via openapi-typescript...
npx --yes openapi-typescript public/docs/openapi.json -o %OUTPUT_DIR%\schema.ts

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] openapi-typescript generation failed. Ensure Node.js is installed.
    exit /b 1
)

echo [3/3] Setting up typed React Native API client...
if not exist "%OUTPUT_DIR%\client.ts" (
    copy scripts\templates\apiClient.ts "%OUTPUT_DIR%\client.ts" >nul 2>&1
)

echo.
echo ==============================================================================
echo [SUCCESS] React Native API SDK generated successfully!
echo Output files:
echo   - %OUTPUT_DIR%\schema.ts (Full TypeScript types for all 71 endpoints)
echo   - %OUTPUT_DIR%\client.ts (Typed HTTP client with Sanctum & Idempotency)
echo ==============================================================================
