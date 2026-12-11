<?php

namespace App\Services\OpenApi;

class OpenApiSpecBuilder
{
    public function build(): array
    {
        return [
            'openapi' => '3.1.0',
            'info' => $this->getInfo(),
            'servers' => $this->getServers(),
            'tags' => $this->getTags(),
            'paths' => $this->getPaths(),
            'components' => $this->getComponents(),
        ];
    }

    protected function getInfo(): array
    {
        return [
            'title' => 'ZoraFund Mobile API',
            'version' => '1.1.1',
            'description' => "Production-grade, offline-first REST API for ZoraFund Personal Wealth Management System (PWMS SaaS).\nDesigned for high performance and seamless client generation in React Native, Android (Retrofit/Ktor), and iOS (Swift).",
            'contact' => [
                'name' => 'ZoraFund Engineering Team',
                'url' => 'https://zorafund.com',
                'email' => 'api@zorafund.com',
            ],
            'license' => [
                'name' => 'Proprietary',
                'url' => 'https://zorafund.com/terms',
            ],
        ];
    }

    protected function getServers(): array
    {
        $appUrl = config('app.url', 'http://localhost:8000');

        return [
            [
                'url' => $appUrl,
                'description' => 'Current Environment Server',
            ],
            [
                'url' => '/',
                'description' => 'Relative Host Server',
            ],
        ];
    }

    protected function getTags(): array
    {
        return [
            ['name' => 'Authentication', 'description' => 'User registration, Sanctum token authentication, profile management, and Google Play compliance.'],
            ['name' => 'Accounts', 'description' => 'Financial account ledger management (bank accounts, wallets, investments, liabilities).'],
            ['name' => 'Transactions', 'description' => 'Income, expense, and transfer transactions with categorization and filtering.'],
            ['name' => 'Categories', 'description' => 'Transaction categories with icons and color coding.'],
            ['name' => 'Budgets', 'description' => 'Monthly spending budgets and real-time category thresholds.'],
            ['name' => 'Debts', 'description' => 'Liability management, payment records, and Snowball vs. Avalanche simulations.'],
            ['name' => 'Goals', 'description' => 'Target savings goals and milestone linked account deposits.'],
            ['name' => 'Recurring', 'description' => 'Subscriptions, recurring bills, automated schedules, and manual settlement.'],
            ['name' => 'Dashboard', 'description' => 'Single-roundtrip aggregated mobile home dashboard.'],
            ['name' => 'Health Score', 'description' => 'Financial health diagnostic engine, score calculations, and trend history.'],
            ['name' => 'Insights', 'description' => 'Automated financial advice, rule-based notifications, and dismissals.'],
            ['name' => 'Notifications', 'description' => 'In-app alerts, push notifications, and user reminder rules.'],
            ['name' => 'Reports', 'description' => 'Statement of financial position, tax valuation, and transaction exports.'],
            ['name' => 'Sync Engine', 'description' => 'Offline delta synchronization and batch mutation ingestion.'],
            ['name' => 'App Lifecycle', 'description' => 'Application configuration, force-update version guards, and Android App Links.'],
        ];
    }

    protected function getPaths(): array
    {
        return array_merge(
            $this->getAppConfigPaths(),
            $this->getAuthPaths(),
            $this->getAccountPaths(),
            $this->getCategoryPaths(),
            $this->getTransactionPaths(),
            $this->getBudgetPaths(),
            $this->getDebtPaths(),
            $this->getGoalPaths(),
            $this->getLendingPaths(),
            $this->getContactPaths(),
            $this->getRecurringPaths(),
            $this->getDashboardPaths(),
            $this->getReportPaths(),
            $this->getHealthScorePaths(),
            $this->getInsightPaths(),
            $this->getNotificationPaths(),
            $this->getSyncPaths(),
        );
    }

    protected function getAppConfigPaths(): array
    {
        return [
            '/api/ping' => [
                'get' => [
                    'tags' => ['App Lifecycle'],
                    'summary' => 'API health ping',
                    'description' => 'Returns operational status, server timestamp, and active version.',
                    'operationId' => 'appPing',
                    'responses' => [
                        '200' => [
                            'description' => 'API operational',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/PingResponse']]],
                        ],
                    ],
                ],
            ],
            '/api/v1/app/config' => [
                'get' => [
                    'tags' => ['App Lifecycle'],
                    'summary' => 'Mobile app bootstrap configuration',
                    'description' => 'Fetches minimum supported mobile version, force-update directives, store URLs, and feature flags before user authentication.',
                    'operationId' => 'appGetConfig',
                    'responses' => [
                        '200' => [
                            'description' => 'App configuration retrieved',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AppConfigResponse']]],
                        ],
                    ],
                ],
            ],
            '/.well-known/assetlinks.json' => [
                'get' => [
                    'tags' => ['App Lifecycle'],
                    'summary' => 'Android Digital Asset Links',
                    'description' => 'Verification file enabling verified Android App Links for universal deep linking.',
                    'operationId' => 'appGetAssetLinks',
                    'responses' => [
                        '200' => [
                            'description' => 'Asset links statement list',
                            'content' => ['application/json' => ['schema' => ['type' => 'array', 'items' => ['type' => 'object']]]],
                        ],
                    ],
                ],
            ],
        ];
    }

    protected function getAuthPaths(): array
    {
        return [
            '/api/v1/auth/register' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Register new user account',
                    'description' => 'Registers a new user, creates their default categories and accounts, and returns a 30-day Sanctum bearer token.',
                    'operationId' => 'authRegister',
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RegisterRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'User registered successfully',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AuthTokenResponse']]],
                        ],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/auth/login' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Authenticate user and issue Sanctum token',
                    'description' => 'Validates credentials with email + IP rate limiting (5 attempts/min) and returns a personal access token.',
                    'operationId' => 'authLogin',
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LoginRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Authentication successful',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AuthTokenResponse']]],
                        ],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/auth/google' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Sign in with Google',
                    'description' => 'Verifies a Google ID token, finds or creates the user, and returns a Sanctum bearer token.',
                    'operationId' => 'authGoogleLogin',
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoogleAuthRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Authentication successful',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AuthTokenResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/auth/refresh' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Refresh the current access token (sliding session)',
                    'description' => 'Issues a fresh Sanctum token and immediately revokes the current one.',
                    'operationId' => 'authRefreshToken',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => false,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RefreshTokenRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Token refreshed successfully',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AuthTokenResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/auth/forgot-password' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Request password reset OTP',
                    'description' => 'Sends a 6-digit numeric OTP code for mobile password recovery.',
                    'operationId' => 'authForgotPassword',
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ForgotPasswordRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'OTP dispatched',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ForgotPasswordResponse']]],
                        ],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/auth/reset-password' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Reset password with 6-digit OTP',
                    'description' => 'Verifies the numeric OTP and updates the user password, issuing a fresh Sanctum token.',
                    'operationId' => 'authResetPassword',
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ResetPasswordRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Password reset and user authenticated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AuthTokenResponse']]],
                        ],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/auth/me' => [
                'get' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Get current authenticated user profile',
                    'description' => 'Returns profile info, subscription details, plan limits, and notification preferences.',
                    'operationId' => 'authGetProfile',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Authenticated user profile',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UserProfileResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Permanently delete account (Google Play Compliance)',
                    'description' => 'Revokes all Sanctum tokens, unregisters FCM push tokens, and soft-deletes the user profile as required by Google Play Store guidelines.',
                    'operationId' => 'authDeleteAccount',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DeleteAccountRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Account scheduled for deletion',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/auth/profile' => [
                'put' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Update user profile details',
                    'description' => 'Updates name, currency, timezone, and phone number.',
                    'operationId' => 'authUpdateProfile',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateProfileRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Profile updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UserProfileResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/auth/password' => [
                'put' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Change password',
                    'description' => 'Validates existing password and applies a new password.',
                    'operationId' => 'authUpdatePassword',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdatePasswordRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Password updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/auth/devices' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Register device for push notifications',
                    'description' => 'Registers device identifier, platform (android/ios), and FCM push token.',
                    'operationId' => 'authRegisterDevice',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RegisterDeviceRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Device registered',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/auth/email/resend' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Resend email verification notification',
                    'description' => 'Dispatches a fresh 6-digit OTP code and verification link to user email.',
                    'operationId' => 'authResendVerificationEmail',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Verification notification dispatched',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/auth/email/verify' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Verify user email with 6-digit OTP code',
                    'description' => 'Validates the 6-digit verification code and updates email_verified_at timestamp.',
                    'operationId' => 'authVerifyEmail',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => [
                            'application/json' => [
                                'schema' => [
                                    'type' => 'object',
                                    'required' => ['code'],
                                    'properties' => [
                                        'code' => ['type' => 'string', 'example' => '123456'],
                                    ],
                                ],
                            ],
                        ],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Email address verified successfully',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UserProfileResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/auth/logout' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Log out current device',
                    'description' => 'Revokes the current bearer token.',
                    'operationId' => 'authLogout',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Current token revoked',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/auth/logout-all' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Log out of all devices',
                    'description' => 'Revokes all active Sanctum tokens for the user.',
                    'operationId' => 'authLogoutAll',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'All tokens revoked',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/auth/avatar' => [
                'post' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Upload or replace profile photo',
                    'description' => 'Uploads a profile avatar image (JPEG, PNG, WebP up to 5MB) and returns the updated user profile with avatar_url.',
                    'operationId' => 'authUploadAvatar',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => [
                            'multipart/form-data' => [
                                'schema' => [
                                    'type' => 'object',
                                    'required' => ['avatar'],
                                    'properties' => [
                                        'avatar' => [
                                            'type' => 'string',
                                            'format' => 'binary',
                                            'description' => 'Avatar image (JPEG, PNG, WebP, max 5MB)',
                                        ],
                                    ],
                                ],
                            ],
                        ],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Profile photo updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UserProfileResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Authentication'],
                    'summary' => 'Remove profile photo',
                    'description' => 'Deletes the stored avatar file and clears avatar_url on the user profile.',
                    'operationId' => 'authRemoveAvatar',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Profile photo removed',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UserProfileResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
        ];
    }

    protected function getAccountPaths(): array
    {
        return [
            '/api/v1/accounts' => [
                'get' => [
                    'tags' => ['Accounts'],
                    'summary' => 'List all user accounts',
                    'description' => 'Returns active financial accounts along with calculated net worth and liquid balances.',
                    'operationId' => 'accountsList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'List of accounts with meta totals',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Accounts'],
                    'summary' => 'Create a new account',
                    'description' => 'Enforces plan max_accounts tier limits and validates currency.',
                    'operationId' => 'accountsCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreAccountRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Account created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '403' => ['$ref' => '#/components/responses/Forbidden'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/accounts/{account}' => [
                'get' => [
                    'tags' => ['Accounts'],
                    'summary' => 'Get account details',
                    'description' => 'Returns single account information.',
                    'operationId' => 'accountsGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'account', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Account found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Accounts'],
                    'summary' => 'Update account',
                    'description' => 'Updates account name, type, color, icon, or institution.',
                    'operationId' => 'accountsUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'account', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateAccountRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Account updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Accounts'],
                    'summary' => 'Soft-delete account',
                    'description' => 'Archives account and excludes it from active balance aggregations.',
                    'operationId' => 'accountsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'account', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Account soft-deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/accounts/trashed' => [
                'get' => [
                    'tags' => ['Accounts'],
                    'summary' => 'List soft-deleted accounts',
                    'description' => 'Returns archived accounts available for restore.',
                    'operationId' => 'accountsTrashed',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Trashed accounts list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/accounts/{id}/restore' => [
                'post' => [
                    'tags' => ['Accounts'],
                    'summary' => 'Restore soft-deleted account',
                    'description' => 'Restores a previously archived account back to active status.',
                    'operationId' => 'accountsRestore',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'id', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Account restored',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/accounts/{account}/reconcile' => [
                'post' => [
                    'tags' => ['Accounts'],
                    'summary' => 'Reconcile account balance against a bank statement',
                    'description' => 'Adjusts the account balance to the verified actual balance and records an auditable reconciliation entry with an offsetting ledger transaction.',
                    'operationId' => 'accountsReconcile',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'account', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ReconcileAccountRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Account balance reconciled successfully',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/AccountSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '409' => ['$ref' => '#/components/responses/Conflict'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
        ];
    }

    protected function getCategoryPaths(): array
    {
        return [
            '/api/v1/categories' => [
                'get' => [
                    'tags' => ['Categories'],
                    'summary' => 'List transaction categories',
                    'description' => 'Returns all system and user custom categories with color codes and icons.',
                    'operationId' => 'categoriesList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Categories array',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/CategoryListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Categories'],
                    'summary' => 'Create custom category',
                    'description' => 'Creates a user custom category.',
                    'operationId' => 'categoriesCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreCategoryRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Category created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/CategorySingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/categories/{category}' => [
                'delete' => [
                    'tags' => ['Categories'],
                    'summary' => 'Delete custom category',
                    'description' => 'Deletes user custom category. System categories are protected.',
                    'operationId' => 'categoriesDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'category', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Category deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '403' => ['$ref' => '#/components/responses/Forbidden'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getTransactionPaths(): array
    {
        return [
            '/api/v1/transactions' => [
                'get' => [
                    'tags' => ['Transactions'],
                    'summary' => 'List and filter transactions',
                    'description' => 'Paginated transactions list with filtering by account_id, category_id, type, date range, search query, and tags.',
                    'operationId' => 'transactionsList',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'page', 'in' => 'query', 'schema' => ['type' => 'integer', 'default' => 1]],
                        ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'default' => 20]],
                        ['name' => 'account_id', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['name' => 'category_id', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['name' => 'type', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => ['income', 'expense', 'transfer']]],
                        ['name' => 'date_from', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date']],
                        ['name' => 'date_to', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date']],
                        ['name' => 'search', 'in' => 'query', 'schema' => ['type' => 'string']],
                        ['name' => 'tag', 'in' => 'query', 'schema' => ['type' => 'string']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Paginated transactions list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionPaginatedResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Record a new transaction',
                    'description' => 'Creates a transaction and automatically recalculates double-entry ledger account balances. Supports Idempotency-Key.',
                    'operationId' => 'transactionsCreate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreTransactionRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Transaction recorded',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '409' => ['$ref' => '#/components/responses/Conflict'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/transactions/summary' => [
                'get' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Get transaction breakdown summary',
                    'description' => 'Calculates total income, expenses, and net cash flow within the given date period.',
                    'operationId' => 'transactionsGetSummary',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'start_date', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date']],
                        ['name' => 'end_date', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Aggregated totals',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionSummaryResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/transactions/tags' => [
                'get' => [
                    'tags' => ['Transactions'],
                    'summary' => 'List distinct transaction tags',
                    'description' => 'Returns list of all unique tags used across transactions for auto-complete.',
                    'operationId' => 'transactionsGetTags',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Tags list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TagsResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/transactions/{transaction}' => [
                'get' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Get transaction details',
                    'description' => 'Returns transaction record.',
                    'operationId' => 'transactionsGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'transaction', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Transaction found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Update transaction',
                    'description' => 'Updates transaction details and updates linked ledger balances.',
                    'operationId' => 'transactionsUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'transaction', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateTransactionRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Transaction updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Delete transaction',
                    'description' => 'Deletes transaction and reverts account balances.',
                    'operationId' => 'transactionsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'transaction', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Transaction deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/transactions/{transaction}/receipt' => [
                'post' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Upload and attach a receipt file',
                    'description' => 'Uploads a receipt image (JPEG, PNG, WebP) or PDF (up to 10MB) and attaches it to the transaction. Requires an active Pro or Premium subscription with receipt_uploads_enabled entitlement.',
                    'operationId' => 'transactionsUploadReceipt',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'transaction', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => [
                            'multipart/form-data' => [
                                'schema' => [
                                    'type' => 'object',
                                    'required' => ['receipt'],
                                    'properties' => [
                                        'receipt' => [
                                            'type' => 'string',
                                            'format' => 'binary',
                                            'description' => 'Receipt image or document (JPEG, PNG, WebP, PDF, max 10MB)',
                                        ],
                                    ],
                                ],
                            ],
                        ],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Receipt uploaded and transaction updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '403' => ['$ref' => '#/components/responses/Forbidden'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Transactions'],
                    'summary' => 'Delete attached receipt',
                    'description' => 'Deletes the stored receipt file from storage and detaches it from the transaction.',
                    'operationId' => 'transactionsDeleteReceipt',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'transaction', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Receipt deleted and transaction updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TransactionSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getBudgetPaths(): array
    {
        return [
            '/api/v1/budgets' => [
                'get' => [
                    'tags' => ['Budgets'],
                    'summary' => 'Get monthly budgets and spent progress',
                    'description' => 'Returns all category budget allocations, actual spent amounts, remaining allowances, and alert thresholds.',
                    'operationId' => 'budgetsList',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'month', 'in' => 'query', 'schema' => ['type' => 'string', 'example' => '2026-09']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Budget overview',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BudgetOverviewResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Budgets'],
                    'summary' => 'Set or update category budget',
                    'description' => 'Upserts budget allocation for a specific category and month/year.',
                    'operationId' => 'budgetsSet',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/SetBudgetRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Budget saved',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BudgetSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/budgets/{id}' => [
                'get' => [
                    'tags' => ['Budgets'],
                    'summary' => 'Get budget details by budget ID',
                    'description' => 'Returns consumption pacing, historical trend, and recent contributing transactions for a specific budget.',
                    'operationId' => 'budgetsGetById',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'id', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Budget details',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/budgets/category/{categoryId}' => [
                'get' => [
                    'tags' => ['Budgets'],
                    'summary' => 'Get budget details by category ID',
                    'description' => 'Returns consumption pacing, historical trend, and recent contributing transactions for a specific category.',
                    'operationId' => 'budgetsGetByCategory',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'categoryId', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Budget details',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/budgets/{budget}' => [
                'delete' => [
                    'tags' => ['Budgets'],
                    'summary' => 'Delete budget limit',
                    'description' => 'Removes budget allocation for the specified category.',
                    'operationId' => 'budgetsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'budget', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Budget deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getDebtPaths(): array
    {
        return [
            '/api/v1/debts' => [
                'get' => [
                    'tags' => ['Debts'],
                    'summary' => 'List all debts and liabilities',
                    'description' => 'Returns user debts, current balances, interest rates, and minimum payments.',
                    'operationId' => 'debtsList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Debts list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DebtListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Debts'],
                    'summary' => 'Create a debt item',
                    'description' => 'Adds a liability (credit card, personal loan, mortgage, auto loan).',
                    'operationId' => 'debtsCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreDebtRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Debt created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DebtSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/debts/simulation' => [
                'get' => [
                    'tags' => ['Debts'],
                    'summary' => 'Simulate debt payoff strategies (Snowball vs Avalanche)',
                    'description' => 'Computes payoff timeline, total interest saved, and monthly amortization schedules using extra monthly allocations.',
                    'operationId' => 'debtsSimulate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'extra_monthly', 'in' => 'query', 'schema' => ['type' => 'number', 'format' => 'double', 'default' => 0]],
                        ['name' => 'strategy', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => ['snowball', 'avalanche'], 'default' => 'avalanche']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Simulation outcome with comparison',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DebtSimulationResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '429' => ['$ref' => '#/components/responses/RateLimited'],
                    ],
                ],
            ],
            '/api/v1/debts/{debt}' => [
                'get' => [
                    'tags' => ['Debts'],
                    'summary' => 'Get debt details and payment history',
                    'description' => 'Returns single debt record with payment transactions.',
                    'operationId' => 'debtsGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'debt', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Debt found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DebtSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Debts'],
                    'summary' => 'Update debt record',
                    'description' => 'Updates debt parameters (interest rate, minimum payment, balance).',
                    'operationId' => 'debtsUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'debt', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateDebtRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Debt updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DebtSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Debts'],
                    'summary' => 'Delete debt',
                    'description' => 'Deletes debt record.',
                    'operationId' => 'debtsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'debt', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Debt deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/debts/{debt}/payments' => [
                'post' => [
                    'tags' => ['Debts'],
                    'summary' => 'Record debt payment',
                    'description' => 'Logs a debt payment and automatically deducts funds from the specified funding account. Supports Idempotency-Key.',
                    'operationId' => 'debtsRecordPayment',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'debt', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DebtPaymentRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Payment recorded and debt balance reduced',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '409' => ['$ref' => '#/components/responses/Conflict'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
        ];
    }

    protected function getGoalPaths(): array
    {
        return [
            '/api/v1/goals' => [
                'get' => [
                    'tags' => ['Goals'],
                    'summary' => 'List savings goals',
                    'description' => 'Returns active goals with percentage progress, days remaining, and target dates.',
                    'operationId' => 'goalsList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Goals list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Goals'],
                    'summary' => 'Create a savings goal',
                    'description' => 'Creates a target savings goal.',
                    'operationId' => 'goalsCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreGoalRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Goal created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/goals/{goal}' => [
                'get' => [
                    'tags' => ['Goals'],
                    'summary' => 'Get goal details',
                    'description' => 'Returns single goal details.',
                    'operationId' => 'goalsGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'goal', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Goal found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Goals'],
                    'summary' => 'Update goal',
                    'description' => 'Updates target amount, title, or target date.',
                    'operationId' => 'goalsUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'goal', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateGoalRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Goal updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Goals'],
                    'summary' => 'Delete goal',
                    'description' => 'Deletes savings goal.',
                    'operationId' => 'goalsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'goal', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Goal deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/goals/{goal}/deposit' => [
                'post' => [
                    'tags' => ['Goals'],
                    'summary' => 'Deposit funds towards a goal',
                    'description' => 'Transfers money from a specified account to progress toward the goal. Supports Idempotency-Key.',
                    'operationId' => 'goalsDeposit',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'goal', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalDepositRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Deposit recorded',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '409' => ['$ref' => '#/components/responses/Conflict'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/goals/{goal}/withdraw' => [
                'post' => [
                    'tags' => ['Goals'],
                    'summary' => 'Withdraw saved funds from a goal',
                    'description' => 'Reduces the goal current amount and writes a virtual allocation release. Supports Idempotency-Key.',
                    'operationId' => 'goalsWithdraw',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'goal', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalWithdrawRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Withdrawal recorded',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/GoalSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
        ];
    }

    protected function getLendingPaths(): array
    {
        return [
            '/api/v1/lendings' => [
                'get' => [
                    'tags' => ['Lendings'],
                    'summary' => 'List all loans given',
                    'description' => 'Returns loans given out with outstanding balances, recovery progress, and summary totals.',
                    'operationId' => 'lendingsList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Lendings list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Record money lent out',
                    'description' => 'Records a loan given to a borrower, debiting the linked account by the outstanding amount when one is selected.',
                    'operationId' => 'lendingsCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreLendingRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Lending created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/lendings/{lending}' => [
                'get' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Get lending details and transactions',
                    'description' => 'Returns a single loan given with its disbursement and repayment transactions.',
                    'operationId' => 'lendingsGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'lending', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Lending found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Update lending details',
                    'description' => 'Updates borrower details and schedule fields. Balances are ledger-owned and cannot be edited directly.',
                    'operationId' => 'lendingsUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'lending', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateLendingRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Lending updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Delete lending record',
                    'description' => 'Deletes a loan given with no repayments, reversing the outstanding amount back to the linked account.',
                    'operationId' => 'lendingsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'lending', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Lending deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/lendings/{lending}/top-up' => [
                'post' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Lend more to the same borrower',
                    'description' => 'Adds a disbursement to an existing loan, increasing principal and outstanding balance.',
                    'operationId' => 'lendingsTopUp',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'lending', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/TopUpLendingRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Additional amount lent',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/lendings/{lending}/repayments' => [
                'post' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Record a repayment received',
                    'description' => 'Credits the repayment to the selected account; overpayments are capped at the outstanding balance.',
                    'operationId' => 'lendingsRecordRepayment',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'lending', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecordRepaymentRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Repayment recorded',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingRepaymentResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/lendings/{lending}/write-off' => [
                'post' => [
                    'tags' => ['Lendings'],
                    'summary' => 'Mark a loan as lost (write-off)',
                    'description' => 'Clears the outstanding balance without changing any account balance.',
                    'operationId' => 'lendingsWriteOff',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'lending', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => false,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/WriteOffLendingRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Loan marked as lost',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/LendingSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
        ];
    }

    protected function getContactPaths(): array
    {
        return [
            '/api/v1/contacts' => [
                'get' => [
                    'tags' => ['Contacts'],
                    'summary' => 'List contacts',
                    'description' => 'Returns the contact book with net lending/debt balances per person and summary totals.',
                    'operationId' => 'contactsList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Contacts list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ContactListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Contacts'],
                    'summary' => 'Create a contact',
                    'description' => 'Adds a person to the contact book.',
                    'operationId' => 'contactsCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreContactRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Contact created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ContactSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/contacts/{contact}' => [
                'get' => [
                    'tags' => ['Contacts'],
                    'summary' => 'Get contact details',
                    'description' => 'Returns a single contact with linked lendings and debts.',
                    'operationId' => 'contactsGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'contact', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Contact found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ContactSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Contacts'],
                    'summary' => 'Update a contact',
                    'description' => 'Updates contact details.',
                    'operationId' => 'contactsUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'contact', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateContactRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Contact updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ContactSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Contacts'],
                    'summary' => 'Delete a contact',
                    'description' => 'Removes the contact from the contact book; linked loan records are kept.',
                    'operationId' => 'contactsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'contact', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Contact deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getRecurringPaths(): array
    {
        return [
            '/api/v1/recurring' => [
                'get' => [
                    'tags' => ['Recurring'],
                    'summary' => 'List recurring transactions and subscriptions',
                    'description' => 'Returns recurring bills and subscriptions with frequency, next due date, and active/paused state.',
                    'operationId' => 'recurringList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Recurring items list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'post' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Create recurring schedule',
                    'description' => 'Sets up a recurring subscription or payment schedule.',
                    'operationId' => 'recurringCreate',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/StoreRecurringRequest']]],
                    ],
                    'responses' => [
                        '201' => [
                            'description' => 'Recurring item created',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/recurring/audit' => [
                'get' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Subscription audit and annual burn analysis',
                    'description' => 'Returns subscription audit metrics, monthly/annual burn, 90-day payments, and stale schedules.',
                    'operationId' => 'recurringAudit',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Recurring audit breakdown',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringAuditResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/recurring/audit/pause-stale' => [
                'post' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Batch pause all stale subscription schedules',
                    'description' => 'Automatically updates all active expense schedules flagged as stale to paused status.',
                    'operationId' => 'recurringPauseStale',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Stale schedules paused',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/PauseStaleSubscriptionsResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/recurring/{recurring}' => [
                'get' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Get recurring item details',
                    'description' => 'Returns details of a recurring schedule.',
                    'operationId' => 'recurringGet',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'recurring', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Recurring item found',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
                'put' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Update recurring schedule',
                    'description' => 'Updates amount, frequency, next due date, or account.',
                    'operationId' => 'recurringUpdate',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'recurring', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateRecurringRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Recurring item updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
                'delete' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Delete recurring schedule',
                    'description' => 'Removes recurring schedule.',
                    'operationId' => 'recurringDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'recurring', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Recurring schedule deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/recurring/{recurring}/toggle' => [
                'patch' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Toggle active/paused status',
                    'description' => 'Pauses or resumes a recurring transaction schedule.',
                    'operationId' => 'recurringToggle',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'recurring', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Status toggled',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/recurring/{recurring}/settle' => [
                'post' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Settle recurring item immediately',
                    'description' => 'Creates a real transaction entry for the current occurrence and advances the schedule to the next due date.',
                    'operationId' => 'recurringSettle',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'recurring', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'requestBody' => [
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/SettleRecurringRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Occurrence settled',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/RecurringSingleResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/recurring/{recurring}/history' => [
                'get' => [
                    'tags' => ['Recurring'],
                    'summary' => 'Get settlement history for a schedule',
                    'description' => 'Returns the schedule with its generated settlement transactions.',
                    'operationId' => 'recurringHistory',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'recurring', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Settlement history',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getDashboardPaths(): array
    {
        return [
            '/api/v1/dashboard' => [
                'get' => [
                    'tags' => ['Dashboard'],
                    'summary' => 'Get mobile home dashboard (single round-trip)',
                    'description' => 'Aggregates net worth, liquid balances, monthly income/expense flows, 5 recent transactions, top goals, debt totals, upcoming bills, health score, and unread notification counts in a single network request.',
                    'operationId' => 'dashboardGet',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Aggregated dashboard payload',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/DashboardResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
        ];
    }

    protected function getReportPaths(): array
    {
        return [
            '/api/v1/reports/financial-position' => [
                'get' => [
                    'tags' => ['Reports'],
                    'summary' => 'Get statement of financial position',
                    'description' => 'Returns net worth, total assets, total liabilities, asset breakdown by liquid/savings/credit, liability breakdown, and current monthly totals.',
                    'operationId' => 'reportsFinancialPosition',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Financial position snapshot',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/reports/tax-valuation' => [
                'get' => [
                    'tags' => ['Reports'],
                    'summary' => 'Get NBR IT-10B wealth statement data',
                    'description' => 'Returns gross income, total expenses, net savings, assets, liabilities, and net wealth for a Bangladesh fiscal year (YYYY-YYYY) or calendar year.',
                    'operationId' => 'reportsTaxValuation',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'tax_year', 'in' => 'query', 'description' => 'Fiscal year like 2024-2025 or calendar year like 2024', 'schema' => ['type' => 'string', 'example' => '2024-2025']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Tax valuation payload',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/reports/export-transactions' => [
                'get' => [
                    'tags' => ['Reports'],
                    'summary' => 'Export transactions as CSV',
                    'description' => 'Streams a CSV export of the user transactions filtered by date range or tax year for mobile sharing and saving.',
                    'operationId' => 'reportsExportTransactions',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'date_from', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date']],
                        ['name' => 'date_to', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date']],
                        ['name' => 'tax_year', 'in' => 'query', 'description' => 'Fiscal year like 2024-2025 or calendar year like 2024', 'schema' => ['type' => 'string', 'example' => '2024-2025']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'CSV export stream',
                            'content' => ['text/csv' => ['schema' => ['type' => 'string', 'format' => 'binary']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
        ];
    }

    protected function getHealthScorePaths(): array
    {
        return [
            '/api/v1/health-score' => [
                'get' => [
                    'tags' => ['Health Score'],
                    'summary' => 'Get current financial health score',
                    'description' => 'Calculates 0-100 composite score, grade (A to F), and component factors (savings rate, emergency fund, debt ratio, budget discipline).',
                    'operationId' => 'healthScoreGet',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Health score breakdown',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/HealthScoreResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/health-score/diagnostics' => [
                'get' => [
                    'tags' => ['Health Score'],
                    'summary' => 'Get detailed health diagnostic recommendations',
                    'description' => 'Returns actionable financial diagnostic checks (e.g. savings adequacy, debt-to-income stress). Gated by subscription tier.',
                    'operationId' => 'healthScoreGetDiagnostics',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Diagnostics items',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/HealthScoreDiagnosticsResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/health-score/history' => [
                'get' => [
                    'tags' => ['Health Score'],
                    'summary' => 'Get historical health score trend',
                    'description' => 'Returns monthly historical health score points for charting.',
                    'operationId' => 'healthScoreGetHistory',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Score trend history',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/HealthScoreHistoryResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
        ];
    }

    protected function getInsightPaths(): array
    {
        return [
            '/api/v1/insights' => [
                'get' => [
                    'tags' => ['Insights'],
                    'summary' => 'List active financial insights',
                    'description' => 'Rule-based algorithmic advice (unusual spending spikes, budget overruns, savings milestones).',
                    'operationId' => 'insightsList',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Active insights list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/InsightListResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/insights/mark-all-read' => [
                'post' => [
                    'tags' => ['Insights'],
                    'summary' => 'Mark all insights as read',
                    'description' => 'Marks every unread insight as acknowledged.',
                    'operationId' => 'insightsMarkAllRead',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'All insights marked read',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/insights/{insight}' => [
                'delete' => [
                    'tags' => ['Insights'],
                    'summary' => 'Dismiss insight',
                    'description' => 'Permanently dismisses an insight card.',
                    'operationId' => 'insightsDismiss',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'insight', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Insight dismissed',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/insights/{insight}/read' => [
                'patch' => [
                    'tags' => ['Insights'],
                    'summary' => 'Mark single insight as read',
                    'description' => 'Marks an insight as read.',
                    'operationId' => 'insightsMarkRead',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'insight', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Insight marked read',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getNotificationPaths(): array
    {
        return [
            '/api/v1/notifications' => [
                'get' => [
                    'tags' => ['Notifications'],
                    'summary' => 'List user notifications',
                    'description' => 'Returns in-app notifications with read/unread status.',
                    'operationId' => 'notificationsList',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'page', 'in' => 'query', 'schema' => ['type' => 'integer', 'default' => 1]],
                        ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'default' => 20]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Notifications list',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/NotificationPaginatedResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/notifications/read-all' => [
                'post' => [
                    'tags' => ['Notifications'],
                    'summary' => 'Mark all notifications as read',
                    'description' => 'Sets read_at on all unread notifications.',
                    'operationId' => 'notificationsReadAll',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Notifications marked read',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/notifications/test-push' => [
                'post' => [
                    'tags' => ['Notifications'],
                    'summary' => 'Send test push notification',
                    'description' => 'Dispatches a test push to registered devices plus an in-app drawer entry.',
                    'operationId' => 'notificationsTestPush',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Test push dispatched',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/notifications/rules' => [
                'get' => [
                    'tags' => ['Notifications'],
                    'summary' => 'Get user reminder rules',
                    'description' => 'Returns notification rules for budget alerts, bill reminders, and weekly summaries.',
                    'operationId' => 'notificationsGetRules',
                    'security' => [['bearerAuth' => []]],
                    'responses' => [
                        '200' => [
                            'description' => 'Reminder rules configuration',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/NotificationRulesResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
                'put' => [
                    'tags' => ['Notifications'],
                    'summary' => 'Update reminder rules',
                    'description' => 'Toggles push notification preferences and alert channels.',
                    'operationId' => 'notificationsUpdateRules',
                    'security' => [['bearerAuth' => []]],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/UpdateNotificationRulesRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Reminder rules updated',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/NotificationRulesResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
            '/api/v1/notifications/{id}' => [
                'delete' => [
                    'tags' => ['Notifications'],
                    'summary' => 'Delete notification',
                    'description' => 'Removes single notification item.',
                    'operationId' => 'notificationsDelete',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'id', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Notification deleted',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
            '/api/v1/notifications/{id}/read' => [
                'patch' => [
                    'tags' => ['Notifications'],
                    'summary' => 'Mark notification as read',
                    'description' => 'Sets read_at on notification.',
                    'operationId' => 'notificationsMarkRead',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'id', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string', 'format' => 'uuid']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Notification marked read',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BaseApiResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '404' => ['$ref' => '#/components/responses/NotFound'],
                    ],
                ],
            ],
        ];
    }

    protected function getSyncPaths(): array
    {
        return [
            '/api/v1/sync' => [
                'get' => [
                    'tags' => ['Sync Engine'],
                    'summary' => 'Delta synchronization for offline-first clients',
                    'description' => 'Returns created, updated, and soft-deleted records across accounts, transactions, categories, budgets, and goals since the specified ISO-8601 UTC timestamp. Enables Room / WatermelonDB delta caching.',
                    'operationId' => 'syncDelta',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['name' => 'since', 'in' => 'query', 'required' => false, 'description' => 'ISO-8601 UTC timestamp of last successful sync', 'schema' => ['type' => 'string', 'format' => 'date-time']],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Delta entity collections and server timestamp',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/SyncDeltaResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                    ],
                ],
            ],
            '/api/v1/sync/batch' => [
                'post' => [
                    'tags' => ['Sync Engine'],
                    'summary' => 'Batch upload offline mutations',
                    'description' => 'Atomically processes offline transactions recorded while disconnected. Requires Idempotency-Key.',
                    'operationId' => 'syncBatch',
                    'security' => [['bearerAuth' => []]],
                    'parameters' => [
                        ['$ref' => '#/components/parameters/IdempotencyKey'],
                    ],
                    'requestBody' => [
                        'required' => true,
                        'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BatchSyncRequest']]],
                    ],
                    'responses' => [
                        '200' => [
                            'description' => 'Batch sync outcomes',
                            'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/BatchSyncResponse']]],
                        ],
                        '401' => ['$ref' => '#/components/responses/Unauthorized'],
                        '409' => ['$ref' => '#/components/responses/Conflict'],
                        '422' => ['$ref' => '#/components/responses/ValidationError'],
                    ],
                ],
            ],
        ];
    }

    protected function getComponents(): array
    {
        return [
            'securitySchemes' => [
                'bearerAuth' => [
                    'type' => 'http',
                    'scheme' => 'bearer',
                    'bearerFormat' => 'Sanctum Token',
                    'description' => 'Enter your Personal Access Token issued by /api/v1/auth/login or register.',
                ],
            ],
            'parameters' => [
                'IdempotencyKey' => [
                    'name' => 'Idempotency-Key',
                    'in' => 'header',
                    'required' => false,
                    'description' => 'Unique UUID generated by client to prevent duplicate mutation processing during network retries.',
                    'schema' => ['type' => 'string', 'format' => 'uuid'],
                ],
            ],
            'responses' => [
                'Unauthorized' => [
                    'description' => 'Unauthenticated or invalid token',
                    'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ErrorResponse']]],
                ],
                'Forbidden' => [
                    'description' => 'Forbidden action or tier limit exceeded',
                    'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ErrorResponse']]],
                ],
                'NotFound' => [
                    'description' => 'Resource not found',
                    'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ErrorResponse']]],
                ],
                'Conflict' => [
                    'description' => 'Concurrent mutation in progress with same Idempotency-Key',
                    'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ErrorResponse']]],
                ],
                'ValidationError' => [
                    'description' => 'Validation failure on submitted parameters',
                    'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ValidationErrorResponse']]],
                ],
                'RateLimited' => [
                    'description' => 'Too many requests; rate limit threshold exceeded',
                    'headers' => [
                        'Retry-After' => ['description' => 'Seconds to wait before retrying', 'schema' => ['type' => 'integer']],
                    ],
                    'content' => ['application/json' => ['schema' => ['$ref' => '#/components/schemas/ErrorResponse']]],
                ],
            ],
            'schemas' => $this->getSchemas(),
        ];
    }

    protected function getSchemas(): array
    {
        return [
            // Standard Envelopes
            'BaseApiResponse' => [
                'type' => 'object',
                'required' => ['success', 'message', 'meta'],
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'message' => ['type' => ['string', 'null'], 'example' => 'Operation completed successfully.'],
                    'data' => ['type' => ['object', 'array', 'null']],
                    'meta' => [
                        'type' => 'object',
                        'properties' => [
                            'timestamp' => ['type' => 'string', 'format' => 'date-time'],
                            'version' => ['type' => 'string', 'example' => 'v1'],
                        ],
                    ],
                    'errors' => ['type' => ['object', 'null'], 'nullable' => true],
                ],
            ],
            'ErrorResponse' => [
                'type' => 'object',
                'required' => ['success', 'message'],
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => false],
                    'message' => ['type' => 'string', 'example' => 'Resource not found or unauthorized.'],
                    'data' => ['type' => 'null', 'nullable' => true],
                    'meta' => [
                        'type' => 'object',
                        'properties' => [
                            'timestamp' => ['type' => 'string', 'format' => 'date-time'],
                            'version' => ['type' => 'string', 'example' => 'v1'],
                        ],
                    ],
                    'errors' => ['type' => ['object', 'null'], 'nullable' => true],
                ],
            ],
            'ValidationErrorResponse' => [
                'type' => 'object',
                'required' => ['success', 'message', 'errors'],
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => false],
                    'message' => ['type' => 'string', 'example' => 'The given data was invalid.'],
                    'data' => ['type' => 'null', 'nullable' => true],
                    'meta' => [
                        'type' => 'object',
                        'properties' => [
                            'timestamp' => ['type' => 'string', 'format' => 'date-time'],
                            'version' => ['type' => 'string', 'example' => 'v1'],
                        ],
                    ],
                    'errors' => [
                        'type' => 'object',
                        'additionalProperties' => [
                            'type' => 'array',
                            'items' => ['type' => 'string'],
                        ],
                        'example' => [
                            'email' => ['The email field is required.'],
                            'amount' => ['The amount must be greater than 0.'],
                        ],
                    ],
                ],
            ],
            'PaginationMeta' => [
                'type' => 'object',
                'required' => ['current_page', 'per_page', 'total', 'total_pages', 'has_more'],
                'properties' => [
                    'current_page' => ['type' => 'integer', 'example' => 1],
                    'per_page' => ['type' => 'integer', 'example' => 20],
                    'total' => ['type' => 'integer', 'example' => 45],
                    'total_pages' => ['type' => 'integer', 'example' => 3],
                    'has_more' => ['type' => 'boolean', 'example' => true],
                ],
            ],

            // Auth Requests & Responses
            'RegisterRequest' => [
                'type' => 'object',
                'required' => ['name', 'email', 'password', 'password_confirmation'],
                'properties' => [
                    'name' => ['type' => 'string', 'example' => 'John Doe'],
                    'email' => ['type' => 'string', 'format' => 'email', 'example' => 'john@example.com'],
                    'password' => ['type' => 'string', 'format' => 'password', 'minLength' => 8, 'example' => 'SecurePass123!'],
                    'password_confirmation' => ['type' => 'string', 'example' => 'SecurePass123!'],
                    'currency' => ['type' => 'string', 'minLength' => 3, 'maxLength' => 3, 'default' => 'BDT', 'example' => 'BDT'],
                    'device_name' => ['type' => 'string', 'example' => 'Pixel 9 Pro'],
                ],
            ],
            'LoginRequest' => [
                'type' => 'object',
                'required' => ['email', 'password'],
                'properties' => [
                    'email' => ['type' => 'string', 'format' => 'email', 'example' => 'john@example.com'],
                    'password' => ['type' => 'string', 'format' => 'password', 'example' => 'SecurePass123!'],
                    'device_name' => ['type' => 'string', 'example' => 'iPhone 16 Pro'],
                ],
            ],
            'ForgotPasswordRequest' => [
                'type' => 'object',
                'required' => ['email'],
                'properties' => [
                    'email' => ['type' => 'string', 'format' => 'email', 'example' => 'john@example.com'],
                ],
            ],
            'ForgotPasswordResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'message' => ['type' => 'string', 'example' => 'A password reset code has been sent to your email.'],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'otp_sent' => ['type' => 'boolean', 'example' => true],
                            'dev_otp' => ['type' => ['string', 'null'], 'description' => 'Only present in local development environment'],
                        ],
                    ],
                ],
            ],
            'ResetPasswordRequest' => [
                'type' => 'object',
                'required' => ['email', 'code', 'password', 'password_confirmation'],
                'properties' => [
                    'email' => ['type' => 'string', 'format' => 'email', 'example' => 'john@example.com'],
                    'code' => ['type' => 'string', 'minLength' => 6, 'maxLength' => 6, 'example' => '123456'],
                    'password' => ['type' => 'string', 'minLength' => 8, 'example' => 'NewSecurePassword123!'],
                    'password_confirmation' => ['type' => 'string', 'example' => 'NewSecurePassword123!'],
                    'device_name' => ['type' => 'string', 'example' => 'Pixel 9 Pro'],
                ],
            ],
            'DeleteAccountRequest' => [
                'type' => 'object',
                'required' => ['password'],
                'properties' => [
                    'password' => ['type' => 'string', 'format' => 'password', 'description' => 'Current password to confirm account deletion'],
                ],
            ],
            'UpdateProfileRequest' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string', 'example' => 'John Doe'],
                    'currency' => ['type' => 'string', 'minLength' => 3, 'maxLength' => 3, 'example' => 'BDT'],
                    'timezone' => ['type' => 'string', 'example' => 'Asia/Dhaka'],
                    'phone' => ['type' => 'string', 'example' => '+8801712345678'],
                ],
            ],
            'UpdatePasswordRequest' => [
                'type' => 'object',
                'required' => ['current_password', 'password', 'password_confirmation'],
                'properties' => [
                    'current_password' => ['type' => 'string', 'format' => 'password'],
                    'password' => ['type' => 'string', 'minLength' => 8],
                    'password_confirmation' => ['type' => 'string'],
                ],
            ],
            'RegisterDeviceRequest' => [
                'type' => 'object',
                'required' => ['device_id'],
                'properties' => [
                    'device_id' => ['type' => 'string', 'example' => 'd83f8e40-8bca-4b08'],
                    'device_name' => ['type' => 'string', 'example' => 'Galaxy S24'],
                    'fcm_token' => ['type' => 'string', 'example' => 'e7J0x...fcm-token'],
                    'platform' => ['type' => 'string', 'enum' => ['android', 'ios'], 'default' => 'android'],
                ],
            ],
            'AuthTokenResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'message' => ['type' => 'string', 'example' => 'Authenticated successfully.'],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'user' => ['$ref' => '#/components/schemas/UserResource'],
                            'token' => ['type' => 'string', 'example' => '1|91a0...sanctum-token'],
                            'token_type' => ['type' => 'string', 'example' => 'Bearer'],
                            'expires_in_days' => ['type' => 'integer', 'example' => 30],
                        ],
                    ],
                ],
            ],
            'UserProfileResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/UserResource'],
                ],
            ],
            'UserResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'name' => ['type' => 'string', 'example' => 'John Doe'],
                    'email' => ['type' => 'string', 'format' => 'email', 'example' => 'john@example.com'],
                    'email_verified_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'is_email_verified' => ['type' => 'boolean', 'example' => true],
                    'currency' => ['type' => 'string', 'example' => 'BDT'],
                    'timezone' => ['type' => 'string', 'example' => 'Asia/Dhaka'],
                    'locale' => ['type' => 'string', 'example' => 'en'],
                    'avatar_url' => ['type' => 'string', 'format' => 'uri', 'nullable' => true],
                    'is_suspended' => ['type' => 'boolean', 'example' => false],
                    'subscription' => ['type' => 'object'],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],

            // App Lifecycle
            'PingResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'message' => ['type' => 'string', 'example' => 'ZoraFund API is operational.'],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'app' => ['type' => 'string', 'example' => 'ZoraFund'],
                            'version' => ['type' => 'string', 'example' => '1.1.1'],
                            'api_version' => ['type' => 'string', 'example' => 'v1'],
                            'time' => ['type' => 'string', 'format' => 'date-time'],
                        ],
                    ],
                ],
            ],
            'AppConfigResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'app_name' => ['type' => 'string', 'example' => 'ZoraFund'],
                            'versioning' => [
                                'type' => 'object',
                                'properties' => [
                                    'min_supported_version' => ['type' => 'string', 'example' => '1.1.1'],
                                    'latest_version' => ['type' => 'string', 'example' => '1.1.1'],
                                    'force_update' => ['type' => 'boolean', 'example' => false],
                                    'play_store_url' => ['type' => 'string'],
                                    'app_store_url' => ['type' => 'string'],
                                ],
                            ],
                            'features' => [
                                'type' => 'object',
                                'properties' => [
                                    'offline_sync' => ['type' => 'boolean', 'example' => true],
                                    'biometric_auth' => ['type' => 'boolean', 'example' => true],
                                    'receipt_scanning' => ['type' => 'boolean', 'example' => false],
                                ],
                            ],
                            'maintenance_mode' => ['type' => 'boolean', 'example' => false],
                        ],
                    ],
                ],
            ],

            // Account Models
            'StoreAccountRequest' => [
                'type' => 'object',
                'required' => ['name', 'type', 'initial_balance'],
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255, 'example' => 'City Bank Savings'],
                    'type' => ['type' => 'string', 'enum' => ['cash', 'bank', 'wallet', 'credit_card', 'investment', 'other', 'checking', 'savings', 'loan'], 'example' => 'bank'],
                    'provider' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'account_number' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'initial_balance' => ['type' => 'number', 'format' => 'double', 'minimum' => 0, 'maximum' => 9999999999.99, 'example' => 25000.00],
                    'currency' => ['type' => 'string', 'minLength' => 3, 'maxLength' => 3, 'example' => 'BDT'],
                    'is_active' => ['type' => 'boolean'],
                    'include_in_net_worth' => ['type' => 'boolean'],
                    'notes' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                ],
            ],
            'UpdateAccountRequest' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string'],
                    'type' => ['type' => 'string', 'enum' => ['checking', 'savings', 'credit_card', 'investment', 'loan', 'cash', 'other']],
                    'color' => ['type' => 'string'],
                    'icon' => ['type' => 'string'],
                    'institution_name' => ['type' => 'string'],
                ],
            ],
            'AccountResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'name' => ['type' => 'string', 'example' => 'Main Checking'],
                    'type' => ['type' => 'string', 'example' => 'bank'],
                    'provider' => ['type' => ['string', 'null']],
                    'account_number' => ['type' => ['string', 'null']],
                    'initial_balance' => ['type' => 'number', 'format' => 'double', 'example' => 50000.00],
                    'balance' => ['type' => 'number', 'format' => 'double', 'example' => 45000.50],
                    'currency' => ['type' => 'string', 'example' => 'BDT'],
                    'is_active' => ['type' => 'boolean', 'example' => true],
                    'include_in_net_worth' => ['type' => 'boolean', 'example' => true],
                    'notes' => ['type' => ['string', 'null']],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'ReconcileAccountRequest' => [
                'type' => 'object',
                'required' => ['actual_balance'],
                'properties' => [
                    'actual_balance' => ['type' => 'number', 'format' => 'double', 'example' => 50000.00],
                    'reason' => ['type' => 'string', 'nullable' => true, 'example' => 'Bank statement verification'],
                    'reconciliation_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true, 'example' => '2026-09-20'],
                ],
            ],
            'AccountListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'array',
                        'items' => ['$ref' => '#/components/schemas/AccountResource'],
                    ],
                    'meta' => [
                        'type' => 'object',
                        'properties' => [
                            'net_worth' => ['type' => 'number', 'format' => 'double', 'example' => 125000.00],
                            'liquid_balance' => ['type' => 'number', 'format' => 'double', 'example' => 85000.00],
                            'total_accounts' => ['type' => 'integer', 'example' => 4],
                        ],
                    ],
                ],
            ],
            'AccountSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/AccountResource'],
                ],
            ],

            // Category Models
            'CategoryResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'name' => ['type' => 'string', 'example' => 'Groceries'],
                    'color' => ['type' => 'string', 'example' => '#10B981'],
                    'type' => ['type' => 'string', 'enum' => ['credit', 'debit', 'income', 'expense', 'transfer']],
                    'is_system' => ['type' => 'boolean', 'example' => true],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'StoreCategoryRequest' => [
                'type' => 'object',
                'required' => ['name', 'type'],
                'properties' => [
                    'name' => ['type' => 'string', 'example' => 'Pet Supplies'],
                    'type' => ['type' => 'string', 'enum' => ['income', 'expense']],
                    'color' => ['type' => 'string', 'example' => '#EC4899'],
                    'icon' => ['type' => 'string', 'example' => 'paw'],
                ],
            ],
            'CategoryListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'array',
                        'items' => ['$ref' => '#/components/schemas/CategoryResource'],
                    ],
                ],
            ],
            'CategorySingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/CategoryResource'],
                ],
            ],

            // Transaction Models
            'TransactionResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'lending_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'to_account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'category_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'debt_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'type' => ['type' => 'string', 'enum' => ['credit', 'debit', 'transfer'], 'example' => 'debit'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'example' => 1250.00],
                    'transaction_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-09-09'],
                    'description' => ['type' => ['string', 'null'], 'example' => 'Weekly supermarket groceries'],
                    'notes' => ['type' => ['string', 'null']],
                    'payee' => ['type' => ['string', 'null']],
                    'reference' => ['type' => ['string', 'null']],
                    'is_recurring' => ['type' => 'boolean', 'example' => false],
                    'tags' => ['type' => 'array', 'items' => ['type' => 'string'], 'example' => ['food', 'home']],
                    'metadata' => ['type' => 'object', 'nullable' => true, 'additionalProperties' => true],
                    'receipt_url' => ['type' => ['string', 'null'], 'format' => 'uri'],
                    'has_receipt' => ['type' => 'boolean', 'example' => true],
                    'account' => [
                        'type' => 'object', 'nullable' => true,
                        'properties' => [
                            'id' => ['type' => 'string', 'format' => 'uuid'],
                            'name' => ['type' => 'string'],
                            'type' => ['type' => 'string'],
                        ],
                    ],
                    'to_account' => [
                        'type' => 'object', 'nullable' => true,
                        'properties' => [
                            'id' => ['type' => 'string', 'format' => 'uuid'],
                            'name' => ['type' => 'string'],
                            'type' => ['type' => 'string'],
                        ],
                    ],
                    'category' => [
                        'type' => 'object', 'nullable' => true,
                        'properties' => [
                            'id' => ['type' => 'string', 'format' => 'uuid'],
                            'name' => ['type' => 'string'],
                            'type' => ['type' => 'string'],
                            'color' => ['type' => 'string', 'nullable' => true],
                        ],
                    ],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'StoreTransactionRequest' => [
                'type' => 'object',
                'required' => ['account_id', 'type', 'amount', 'transaction_date'],
                'properties' => [
                    'account_id' => ['type' => 'string', 'format' => 'uuid'],
                    'category_id' => ['type' => 'string', 'format' => 'uuid'],
                    'type' => ['type' => 'string', 'enum' => ['credit', 'debit', 'transfer']],
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 750.50],
                    'transaction_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-09-09'],
                    'description' => ['type' => 'string', 'example' => 'Dinner with family'],
                    'tags' => ['type' => 'array', 'items' => ['type' => 'string']],
                    'to_account_id' => ['type' => 'string', 'format' => 'uuid', 'description' => 'Required when type is transfer'],
                ],
            ],
            'UpdateTransactionRequest' => [
                'type' => 'object',
                'properties' => [
                    'amount' => ['type' => 'number', 'format' => 'double'],
                    'category_id' => ['type' => 'string', 'format' => 'uuid'],
                    'transaction_date' => ['type' => 'string', 'format' => 'date'],
                    'description' => ['type' => 'string'],
                    'tags' => ['type' => 'array', 'items' => ['type' => 'string']],
                ],
            ],
            'TransactionPaginatedResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/TransactionResource']],
                    'meta' => [
                        'type' => 'object',
                        'properties' => [
                            'pagination' => ['$ref' => '#/components/schemas/PaginationMeta'],
                        ],
                    ],
                ],
            ],
            'TransactionSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/TransactionResource'],
                ],
            ],
            'TransactionSummaryResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'inflow' => ['type' => 'number', 'format' => 'double', 'example' => 85000.00],
                            'outflow' => ['type' => 'number', 'format' => 'double', 'example' => 32400.00],
                            'net' => ['type' => 'number', 'format' => 'double', 'example' => 52600.00],
                            'total_income' => ['type' => 'number', 'format' => 'double', 'example' => 85000.00, 'description' => 'BC alias of inflow.'],
                            'total_expenses' => ['type' => 'number', 'format' => 'double', 'example' => 32400.00, 'description' => 'BC alias of outflow.'],
                            'net_savings' => ['type' => 'number', 'format' => 'double', 'example' => 52600.00, 'description' => 'BC alias of net.'],
                            'savings_rate' => ['type' => 'number', 'format' => 'double', 'example' => 61.88],
                            'total_count' => ['type' => 'integer', 'example' => 42],
                            'period_label' => ['type' => 'string', 'example' => 'Sep 2026'],
                        ],
                    ],
                ],
            ],
            'TagsResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['type' => 'string'], 'example' => ['groceries', 'travel', 'rent', 'utilities']],
                ],
            ],

            // Budget Models
            'BudgetResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'category_id' => ['type' => 'string', 'format' => 'uuid'],
                    'category' => ['type' => 'object'],
                    'month' => ['type' => 'string', 'example' => '2026-09'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'example' => 15000.00],
                    'notes' => ['type' => 'string', 'nullable' => true],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'BudgetOverviewResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'month' => ['type' => 'string', 'example' => '2026-09'],
                            'month_label' => ['type' => 'string', 'example' => 'September 2026'],
                            'total_budgeted' => ['type' => 'number', 'format' => 'double', 'example' => 60000.00],
                            'total_spent' => ['type' => 'number', 'format' => 'double', 'example' => 43289.00],
                            'uncategorized_spent' => ['type' => 'number', 'format' => 'double', 'example' => 1200.00],
                            'remaining_budget' => ['type' => 'number', 'format' => 'double', 'example' => 16711.00],
                            'overall_percentage' => ['type' => 'number', 'format' => 'double', 'example' => 72.1],
                            'categories' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                                        'category_id' => ['type' => 'string', 'format' => 'uuid'],
                                        'category_name' => ['type' => 'string', 'example' => 'Groceries'],
                                        'category_color' => ['type' => 'string', 'example' => '#10B981'],
                                        'budget_amount' => ['type' => 'number', 'format' => 'double', 'example' => 15000.00],
                                        'spent_amount' => ['type' => 'number', 'format' => 'double', 'example' => 9200.00],
                                        'remaining' => ['type' => 'number', 'format' => 'double', 'example' => 5800.00],
                                        'percentage' => ['type' => 'number', 'format' => 'double', 'example' => 61.3],
                                        'status' => ['type' => 'string', 'enum' => ['good', 'warning', 'exceeded', 'unbudgeted'], 'example' => 'good'],
                                        'notes' => ['type' => 'string', 'nullable' => true],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
            'SetBudgetRequest' => [
                'type' => 'object',
                'required' => ['category_id', 'amount', 'month'],
                'properties' => [
                    'category_id' => ['type' => 'string', 'format' => 'uuid'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 15000.00],
                    'month' => ['type' => 'string', 'pattern' => '^\\d{4}-\\d{2}$', 'example' => '2026-09'],
                    'notes' => ['type' => 'string', 'maxLength' => 500, 'nullable' => true],
                ],
            ],
            'BudgetListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/BudgetResource']],
                ],
            ],
            'BudgetSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/BudgetResource'],
                ],
            ],

            // Debt Models
            'DebtResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'contact_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'linked_account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'name' => ['type' => 'string', 'example' => 'City Bank Credit Card'],
                    'type' => ['type' => 'string', 'nullable' => true, 'example' => 'credit_card'],
                    'lender' => ['type' => 'string', 'nullable' => true, 'example' => 'City Bank'],
                    'lender_name' => ['type' => 'string', 'nullable' => true, 'example' => 'City Bank'],
                    'total_amount' => ['type' => 'number', 'format' => 'double', 'example' => 50000.00],
                    'original_balance' => ['type' => 'number', 'format' => 'double', 'example' => 50000.00],
                    'current_balance' => ['type' => 'number', 'format' => 'double', 'example' => 35000.00],
                    'paid_amount' => ['type' => 'number', 'format' => 'double', 'example' => 15000.00],
                    'progress_percentage' => ['type' => 'number', 'format' => 'double', 'example' => 30.0],
                    'interest_rate' => ['type' => 'number', 'format' => 'double', 'example' => 18.5],
                    'minimum_payment' => ['type' => 'number', 'format' => 'double', 'example' => 2500.00],
                    'next_payment_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-10-15'],
                    'start_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-01-15'],
                    'tenure_months' => ['type' => 'integer', 'nullable' => true, 'example' => 24],
                    'last_paid_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'is_overdue' => ['type' => 'boolean', 'example' => false],
                    'days_until_due' => ['type' => 'integer', 'nullable' => true, 'example' => 12],
                    'status' => ['type' => 'string', 'enum' => ['active', 'paid_off', 'paused']],
                    'notes' => ['type' => 'string', 'nullable' => true],
                    'payments' => ['type' => 'array', 'items' => ['type' => 'object']],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'StoreDebtRequest' => [
                'type' => 'object',
                'required' => ['name'],
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255, 'example' => 'Auto Loan'],
                    'type' => ['type' => 'string', 'enum' => ['credit_card', 'personal_loan', 'mortgage', 'car_loan', 'student_loan', 'other'], 'description' => 'Defaults to other when omitted'],
                    'lender_name' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'total_amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'description' => 'Derived from original_balance/current_balance when omitted'],
                    'current_balance' => ['type' => 'number', 'format' => 'double', 'minimum' => 0, 'example' => 450000.00],
                    'original_balance' => ['type' => 'number', 'format' => 'double', 'example' => 600000.00],
                    'interest_rate' => ['type' => 'number', 'format' => 'double', 'minimum' => 0, 'maximum' => 100, 'nullable' => true, 'example' => 11.0],
                    'minimum_payment' => ['type' => 'number', 'format' => 'double', 'minimum' => 0, 'nullable' => true, 'example' => 18500.00],
                    'next_payment_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true, 'example' => '2026-10-10'],
                    'start_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true, 'example' => '2026-01-10'],
                    'tenure_months' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 360, 'nullable' => true, 'example' => 60],
                    'notes' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                ],
            ],
            'UpdateDebtRequest' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string'],
                    'current_balance' => ['type' => 'number', 'format' => 'double'],
                    'interest_rate' => ['type' => 'number', 'format' => 'double'],
                    'minimum_payment' => ['type' => 'number', 'format' => 'double'],
                ],
            ],
            'DebtPaymentRequest' => [
                'type' => 'object',
                'required' => ['account_id', 'amount', 'payment_date'],
                'properties' => [
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'description' => 'Funding account to deduct payment from'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 5000.00],
                    'payment_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-09-09'],
                    'notes' => ['type' => 'string'],
                ],
            ],
            'DebtSimulationResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'snowball' => ['$ref' => '#/components/schemas/DebtSimulationResult'],
                            'avalanche' => ['$ref' => '#/components/schemas/DebtSimulationResult'],
                        ],
                    ],
                ],
            ],
            'DebtSimulationResult' => [
                'type' => 'object',
                'properties' => [
                    'strategy' => ['type' => 'string', 'example' => 'avalanche'],
                    'feasible' => ['type' => 'boolean', 'example' => true],
                    'months' => ['type' => 'integer', 'example' => 22],
                    'debt_free_date' => ['type' => 'string', 'nullable' => true, 'example' => 'Jul 2028'],
                    'total_interest' => ['type' => 'number', 'format' => 'double', 'example' => 48200.00],
                    'total_paid' => ['type' => 'number', 'format' => 'double', 'example' => 533200.00],
                    'starting_total' => ['type' => 'number', 'format' => 'double', 'example' => 485000.00],
                    'extra_monthly' => ['type' => 'number', 'format' => 'double', 'example' => 5000.00],
                    'payoff_order' => ['type' => 'array', 'items' => ['type' => 'object']],
                    'series' => ['type' => 'array', 'items' => ['type' => 'object']],
                ],
            ],
            'DebtListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/DebtResource']],
                ],
            ],
            'DebtSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/DebtResource'],
                ],
            ],

            // Lending Models
            'LendingResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'contact_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'linked_account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'borrower_name' => ['type' => 'string', 'example' => 'Rahim Uddin'],
                    'borrower_contact' => ['type' => 'string', 'nullable' => true],
                    'purpose' => ['type' => 'string', 'nullable' => true, 'example' => 'Emergency'],
                    'principal_amount' => ['type' => 'number', 'format' => 'double', 'example' => 10000.00],
                    'outstanding_balance' => ['type' => 'number', 'format' => 'double', 'example' => 4000.00],
                    'recovered_amount' => ['type' => 'number', 'format' => 'double', 'example' => 6000.00],
                    'recovery_percentage' => ['type' => 'number', 'format' => 'double', 'example' => 60.0],
                    'lent_on' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'due_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'last_repaid_at' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'last_disbursed_at' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'is_overdue' => ['type' => 'boolean', 'example' => false],
                    'days_until_due' => ['type' => 'integer', 'nullable' => true],
                    'status' => ['type' => 'string', 'enum' => ['active', 'settled', 'written_off']],
                    'include_in_net_worth' => ['type' => 'boolean', 'example' => false],
                    'notes' => ['type' => 'string', 'nullable' => true],
                    'transactions' => ['type' => 'array', 'items' => ['type' => 'object']],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'StoreLendingRequest' => [
                'type' => 'object',
                'required' => ['principal_amount'],
                'properties' => [
                    'contact_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'borrower_name' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true, 'example' => 'Rahim Uddin'],
                    'borrower_contact' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'purpose' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'principal_amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 10000.00],
                    'outstanding_balance' => ['type' => 'number', 'format' => 'double', 'minimum' => 0, 'nullable' => true, 'example' => 10000.00],
                    'lent_on' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'due_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'include_in_net_worth' => ['type' => 'boolean', 'nullable' => true],
                    'notes' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true, 'description' => 'Account to debit the disbursement from'],
                ],
            ],
            'UpdateLendingRequest' => [
                'type' => 'object',
                'properties' => [
                    'contact_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'borrower_name' => ['type' => 'string', 'maxLength' => 255],
                    'borrower_contact' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'purpose' => ['type' => 'string', 'maxLength' => 255, 'nullable' => true],
                    'lent_on' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'due_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'include_in_net_worth' => ['type' => 'boolean', 'nullable' => true],
                    'notes' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                ],
            ],
            'TopUpLendingRequest' => [
                'type' => 'object',
                'required' => ['amount'],
                'properties' => [
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 2000.00],
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'notes' => ['type' => 'string', 'maxLength' => 500, 'nullable' => true],
                ],
            ],
            'RecordRepaymentRequest' => [
                'type' => 'object',
                'required' => ['amount'],
                'properties' => [
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 2000.00],
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                ],
            ],
            'WriteOffLendingRequest' => [
                'type' => 'object',
                'properties' => [
                    'reason' => ['type' => 'string', 'maxLength' => 500, 'nullable' => true],
                ],
            ],
            'LendingListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'lendings' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/LendingResource']],
                            'summary' => ['type' => 'object'],
                        ],
                    ],
                ],
            ],
            'LendingSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/LendingResource'],
                ],
            ],
            'LendingRepaymentResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'lending' => ['$ref' => '#/components/schemas/LendingResource'],
                            'amount_received' => ['type' => 'number', 'format' => 'double', 'example' => 2000.00],
                        ],
                    ],
                ],
            ],

            // Contact Models
            'ContactResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'name' => ['type' => 'string', 'example' => 'Rahim Uddin'],
                    'phone' => ['type' => 'string', 'nullable' => true],
                    'email' => ['type' => 'string', 'format' => 'email', 'nullable' => true],
                    'relationship' => ['type' => 'string', 'nullable' => true],
                    'notes' => ['type' => 'string', 'nullable' => true],
                    'they_owe_you' => ['type' => 'number', 'format' => 'double', 'example' => 4000.00],
                    'you_owe_them' => ['type' => 'number', 'format' => 'double', 'example' => 0.00],
                    'net_balance' => ['type' => 'number', 'format' => 'double', 'example' => 4000.00],
                    'lendings_count' => ['type' => 'integer'],
                    'debts_count' => ['type' => 'integer'],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'StoreContactRequest' => [
                'type' => 'object',
                'required' => ['name'],
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255, 'example' => 'Rahim Uddin'],
                    'phone' => ['type' => 'string', 'maxLength' => 100, 'nullable' => true],
                    'email' => ['type' => 'string', 'format' => 'email', 'maxLength' => 255, 'nullable' => true],
                    'relationship' => ['type' => 'string', 'maxLength' => 100, 'nullable' => true],
                    'notes' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                ],
            ],
            'UpdateContactRequest' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255],
                    'phone' => ['type' => 'string', 'maxLength' => 100, 'nullable' => true],
                    'email' => ['type' => 'string', 'format' => 'email', 'maxLength' => 255, 'nullable' => true],
                    'relationship' => ['type' => 'string', 'maxLength' => 100, 'nullable' => true],
                    'notes' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                ],
            ],
            'ContactListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'contacts' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/ContactResource']],
                            'summary' => ['type' => 'object'],
                        ],
                    ],
                ],
            ],
            'ContactSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/ContactResource'],
                ],
            ],
            'GoogleAuthRequest' => [
                'type' => 'object',
                'required' => ['id_token'],
                'properties' => [
                    'id_token' => ['type' => 'string', 'description' => 'Google ID token from the client'],
                    'device_name' => ['type' => 'string', 'maxLength' => 100, 'nullable' => true],
                    'currency' => ['type' => 'string', 'size' => 3, 'nullable' => true, 'example' => 'BDT'],
                    'timezone' => ['type' => 'string', 'nullable' => true, 'example' => 'Asia/Dhaka'],
                    'locale' => ['type' => 'string', 'maxLength' => 10, 'nullable' => true],
                ],
            ],
            'RefreshTokenRequest' => [
                'type' => 'object',
                'properties' => [
                    'device_name' => ['type' => 'string', 'maxLength' => 100, 'nullable' => true],
                ],
            ],
            'GoalWithdrawRequest' => [
                'type' => 'object',
                'required' => ['amount'],
                'properties' => [
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 10000.00],
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true, 'description' => 'Account the virtual allocation is released to'],
                ],
            ],

            // Goal Models
            'GoalResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'name' => ['type' => 'string', 'example' => 'Emergency Fund 6 Months'],
                    'priority' => ['type' => 'string', 'enum' => ['low', 'medium', 'high'], 'example' => 'medium'],
                    'target_amount' => ['type' => 'number', 'format' => 'double', 'example' => 300000.00],
                    'current_amount' => ['type' => 'number', 'format' => 'double', 'example' => 180000.00],
                    'remaining_amount' => ['type' => 'number', 'format' => 'double', 'example' => 120000.00],
                    'progress_percentage' => ['type' => 'number', 'format' => 'double', 'example' => 60.00],
                    'target_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true, 'example' => '2027-03-31'],
                    'status' => ['type' => 'string', 'example' => 'active'],
                    'notes' => ['type' => 'string', 'nullable' => true],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],

            'StoreGoalRequest' => [
                'type' => 'object',
                'required' => ['name', 'target_amount'],
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255, 'example' => 'Japan Vacation'],
                    'description' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                    'target_amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 1.0, 'example' => 250000.00],
                    'current_amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0, 'nullable' => true],
                    'target_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true, 'example' => '2027-06-01'],
                    'priority' => ['type' => 'string', 'enum' => ['low', 'medium', 'high'], 'nullable' => true],
                ],
            ],
            'UpdateGoalRequest' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255],
                    'description' => ['type' => 'string', 'maxLength' => 1000, 'nullable' => true],
                    'target_amount' => ['type' => 'number', 'format' => 'double'],
                    'target_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                ],
            ],
            'GoalDepositRequest' => [
                'type' => 'object',
                'required' => ['account_id', 'amount'],
                'properties' => [
                    'account_id' => ['type' => 'string', 'format' => 'uuid'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'minimum' => 0.01, 'example' => 10000.00],
                ],
            ],
            'GoalListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/GoalResource']],
                ],
            ],
            'GoalSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/GoalResource'],
                ],
            ],

            // Recurring Models
            'RecurringResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'user_id' => ['type' => 'string', 'format' => 'uuid'],
                    'account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'to_account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'category_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'name' => ['type' => 'string', 'example' => 'Fiber Internet'],
                    'description' => ['type' => ['string', 'null']],
                    'type' => ['type' => 'string', 'enum' => ['expense', 'income', 'transfer'], 'example' => 'expense'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'example' => 2000.00],
                    'frequency' => ['type' => 'string', 'enum' => ['daily', 'weekly', 'fortnightly', 'monthly', 'quarterly', 'yearly'], 'example' => 'monthly'],
                    'end_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'next_due_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-10-01'],
                    'last_paid_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'status' => ['type' => 'string', 'enum' => ['active', 'paused', 'completed', 'cancelled'], 'example' => 'active'],
                    'auto_record' => ['type' => 'boolean', 'example' => false],
                    'channels' => [
                        'type' => 'array',
                        'items' => ['type' => 'string'],
                        'nullable' => true,
                        'description' => 'Notification channels override for reminders',
                    ],
                    'is_overdue' => ['type' => 'boolean', 'example' => false],
                    'is_due_soon' => ['type' => 'boolean', 'example' => false],
                    'account' => [
                        'type' => 'object', 'nullable' => true,
                        'properties' => [
                            'id' => ['type' => 'string', 'format' => 'uuid'],
                            'name' => ['type' => 'string'],
                        ],
                    ],
                    'category' => [
                        'type' => 'object', 'nullable' => true,
                        'properties' => [
                            'id' => ['type' => 'string', 'format' => 'uuid'],
                            'name' => ['type' => 'string'],
                            'color' => ['type' => 'string', 'nullable' => true],
                        ],
                    ],
                    'created_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'deleted_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'StoreRecurringRequest' => [
                'type' => 'object',
                'required' => ['account_id', 'name', 'type', 'amount', 'frequency', 'next_due_date'],
                'properties' => [
                    'account_id' => ['type' => 'string', 'format' => 'uuid'],
                    'category_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                    'name' => ['type' => 'string', 'maxLength' => 255, 'example' => 'Netflix Subscription'],
                    'type' => ['type' => 'string', 'enum' => ['expense', 'income', 'transfer'], 'example' => 'expense'],
                    'amount' => ['type' => 'number', 'format' => 'double', 'example' => 1200.00],
                    'frequency' => ['type' => 'string', 'enum' => ['daily', 'weekly', 'biweekly', 'fortnightly', 'monthly', 'quarterly', 'yearly']],
                    'billing_day' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 31, 'nullable' => true],
                    'next_due_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-09-25'],
                    'end_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                    'total_cycles' => ['type' => 'integer', 'minimum' => 1, 'nullable' => true],
                    'reminder_days' => ['type' => 'integer', 'minimum' => 0, 'maximum' => 30, 'nullable' => true],
                    'to_account_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                ],
            ],
            'UpdateRecurringRequest' => [
                'type' => 'object',
                'properties' => [
                    'name' => ['type' => 'string', 'maxLength' => 255],
                    'amount' => ['type' => 'number', 'format' => 'double'],
                    'next_due_date' => ['type' => 'string', 'format' => 'date'],
                ],
            ],
            'SettleRecurringRequest' => [
                'type' => 'object',
                'properties' => [
                    'settle_date' => ['type' => 'string', 'format' => 'date', 'description' => 'Optional transaction date override'],
                ],
            ],
            'RecurringListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/RecurringResource']],
                ],
            ],
            'RecurringSingleResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['$ref' => '#/components/schemas/RecurringResource'],
                ],
            ],
            'RecurringAuditResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'subscription_count' => ['type' => 'integer', 'example' => 5],
                            'monthly_burn' => ['type' => 'number', 'format' => 'double', 'example' => 12500.00],
                            'annual_burn' => ['type' => 'number', 'format' => 'double', 'example' => 150000.00],
                            'paid_last_90d' => ['type' => 'number', 'format' => 'double', 'example' => 37500.00],
                            'stale_count' => ['type' => 'integer', 'example' => 1],
                            'subscriptions' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'id' => ['type' => 'string', 'format' => 'uuid'],
                                        'name' => ['type' => 'string', 'example' => 'Fiber Internet'],
                                        'amount' => ['type' => 'number', 'format' => 'double', 'example' => 2000.00],
                                        'frequency' => ['type' => 'string', 'example' => 'monthly'],
                                        'monthly_amount' => ['type' => 'number', 'format' => 'double', 'example' => 2000.00],
                                        'yearly_amount' => ['type' => 'number', 'format' => 'double', 'example' => 24000.00],
                                        'next_due_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                                        'last_paid_date' => ['type' => 'string', 'format' => 'date', 'nullable' => true],
                                        'settlements_90d' => ['type' => 'integer', 'example' => 3],
                                        'paid_90d' => ['type' => 'number', 'format' => 'double', 'example' => 6000.00],
                                        'account_name' => ['type' => 'string', 'nullable' => true],
                                        'category_name' => ['type' => 'string', 'nullable' => true],
                                        'stale' => ['type' => 'boolean', 'example' => false],
                                        'top_spend' => ['type' => 'boolean', 'example' => true],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
            'PauseStaleSubscriptionsResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'message' => ['type' => 'string', 'example' => 'Successfully paused 2 stale subscription(s).'],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'paused_count' => ['type' => 'integer', 'example' => 2],
                        ],
                    ],
                ],
            ],

            // Dashboard Aggregation
            'DashboardResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'net_worth' => ['type' => 'number', 'format' => 'double', 'example' => 450000.00],
                            'liquid_assets' => ['type' => 'number', 'format' => 'double', 'example' => 120000.00],
                            'monthly_totals' => [
                                'type' => 'object',
                                'properties' => [
                                    'income' => ['type' => 'number', 'format' => 'double', 'example' => 95000.00],
                                    'expense' => ['type' => 'number', 'format' => 'double', 'example' => 38000.00],
                                    'net' => ['type' => 'number', 'format' => 'double', 'example' => 57000.00],
                                ],
                            ],
                            'recent_transactions' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/TransactionResource']],
                            'goals_summary' => [
                                'type' => 'object',
                                'properties' => [
                                    'total' => ['type' => 'integer', 'example' => 3],
                                    'active' => ['type' => 'integer', 'example' => 2],
                                    'completed' => ['type' => 'integer', 'example' => 1],
                                    'total_target' => ['type' => 'number', 'format' => 'double', 'example' => 300000.00],
                                    'total_saved' => ['type' => 'number', 'format' => 'double', 'example' => 180000.00],
                                    'overall_progress' => ['type' => 'number', 'format' => 'double', 'example' => 60.0],
                                ],
                            ],
                            'active_goals' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/GoalResource']],
                            'debt_summary' => [
                                'type' => 'object',
                                'properties' => [
                                    'total_debts' => ['type' => 'integer', 'example' => 3],
                                    'active_debts' => ['type' => 'integer', 'example' => 2],
                                    'paid_off_debts' => ['type' => 'integer', 'example' => 1],
                                    'total_liabilities' => ['type' => 'number', 'format' => 'double', 'example' => 485000.00],
                                    'total_paid_principal' => ['type' => 'number', 'format' => 'double', 'example' => 15000.00],
                                    'monthly_minimums' => ['type' => 'number', 'format' => 'double', 'example' => 23000.00],
                                    'weighted_apr' => ['type' => 'number', 'format' => 'double', 'example' => 14.2],
                                ],
                            ],
                            'upcoming_recurring' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/RecurringResource']],
                            'upcoming_debts' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/DebtResource']],
                            'category_breakdown' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'category_id' => ['type' => 'string', 'format' => 'uuid', 'nullable' => true],
                                        'category_name' => ['type' => 'string', 'example' => 'Groceries'],
                                        'category_color' => ['type' => 'string', 'example' => '#10B981'],
                                        'total' => ['type' => 'number', 'format' => 'double', 'example' => 12500.00],
                                    ],
                                ],
                            ],
                            'monthly_trend' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'month' => ['type' => 'string', 'example' => '2026-04'],
                                        'income' => ['type' => 'number', 'format' => 'double', 'example' => 95000.00],
                                        'expense' => ['type' => 'number', 'format' => 'double', 'example' => 38000.00],
                                        'net' => ['type' => 'number', 'format' => 'double', 'example' => 57000.00],
                                    ],
                                ],
                            ],
                            'health_score' => [
                                'type' => 'object',
                                'properties' => [
                                    'score' => ['type' => 'integer', 'example' => 84],
                                    'grade' => ['type' => 'string', 'example' => 'B+'],
                                    'status' => ['type' => 'string', 'example' => 'Calculating'],
                                ],
                            ],
                            'unread_insights_count' => ['type' => 'integer', 'example' => 2],
                            'unread_notifications_count' => ['type' => 'integer', 'example' => 1],
                        ],
                    ],
                ],
            ],

            // Health Score
            'HealthScoreResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'score' => ['type' => 'integer', 'example' => 82],
                            'grade' => ['type' => 'string', 'example' => 'B'],
                            'metrics' => ['type' => 'object'],
                            'calculated_at' => ['type' => 'string', 'format' => 'date-time'],
                        ],
                    ],
                ],
            ],
            'HealthScoreDiagnosticsResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['type' => 'object']],
                ],
            ],
            'HealthScoreHistoryResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['type' => 'object']],
                ],
            ],

            // Insights & Notifications
            'InsightResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'type' => ['type' => 'string', 'example' => 'spending_spike'],
                    'title' => ['type' => 'string', 'example' => 'Dining out spending increased 35%'],
                    'description' => ['type' => 'string'],
                    'severity' => ['type' => 'string', 'example' => 'info'],
                    'is_read' => ['type' => 'boolean', 'example' => false],
                    'data' => ['type' => 'object'],
                    'created_at' => ['type' => 'string', 'format' => 'date-time'],
                    'updated_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                ],
            ],
            'InsightListResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/InsightResource']],
                ],
            ],
            'NotificationResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'type' => ['type' => 'string', 'example' => 'BillDueNotification'],
                    'data' => ['type' => 'object'],
                    'read_at' => ['type' => 'string', 'format' => 'date-time', 'nullable' => true],
                    'created_at' => ['type' => 'string', 'format' => 'date-time'],
                ],
            ],
            'NotificationPaginatedResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'notifications' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/NotificationResource']],
                            'unread_count' => ['type' => 'integer', 'example' => 2],
                            'pagination' => [
                                'type' => 'object',
                                'properties' => [
                                    'current_page' => ['type' => 'integer', 'example' => 1],
                                    'per_page' => ['type' => 'integer', 'example' => 20],
                                    'total' => ['type' => 'integer', 'example' => 45],
                                    'has_more' => ['type' => 'boolean', 'example' => true],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
            'NotificationRulesResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'rules' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/ReminderRuleResource']],
                        ],
                    ],
                ],
            ],
            'ReminderRuleResource' => [
                'type' => 'object',
                'properties' => [
                    'id' => ['type' => 'string', 'format' => 'uuid'],
                    'type' => ['type' => 'string', 'example' => 'bill_due'],
                    'enabled' => ['type' => 'boolean', 'example' => true],
                    'days_before' => ['type' => 'array', 'items' => ['type' => 'integer'], 'example' => [3, 1, 0]],
                    'channels' => ['type' => 'array', 'items' => ['type' => 'string'], 'example' => ['database', 'mail', 'fcm']],
                    'digest' => ['type' => 'string', 'example' => 'daily'],
                ],
            ],
            'UpdateNotificationRulesRequest' => [
                'type' => 'object',
                'properties' => [
                    'rules' => ['type' => 'array', 'items' => ['type' => 'object']],
                ],
            ],

            // Offline Sync Schemas (Room & WatermelonDB)
            'SyncDeltaResponse' => [
                'type' => 'object',
                'required' => ['success', 'data'],
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'data' => [
                        'type' => 'object',
                        'required' => ['server_timestamp', 'accounts', 'transactions', 'categories', 'budgets', 'goals', 'deleted_ids'],
                        'properties' => [
                            'server_timestamp' => ['type' => 'string', 'format' => 'date-time', 'description' => 'Store this ISO-8601 UTC timestamp in local storage for next delta query.'],
                            'accounts' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/AccountResource']],
                            'transactions' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/TransactionResource']],
                            'categories' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/CategoryResource']],
                            'budgets' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/BudgetResource']],
                            'goals' => ['type' => 'array', 'items' => ['$ref' => '#/components/schemas/GoalResource']],
                            'deleted_ids' => [
                                'type' => 'object',
                                'description' => 'List of soft-deleted UUIDs to remove or tombstone in local SQLite.',
                                'properties' => [
                                    'accounts' => ['type' => 'array', 'items' => ['type' => 'string', 'format' => 'uuid']],
                                    'transactions' => ['type' => 'array', 'items' => ['type' => 'string', 'format' => 'uuid']],
                                    'categories' => ['type' => 'array', 'items' => ['type' => 'string', 'format' => 'uuid']],
                                    'budgets' => ['type' => 'array', 'items' => ['type' => 'string', 'format' => 'uuid']],
                                    'goals' => ['type' => 'array', 'items' => ['type' => 'string', 'format' => 'uuid']],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
            'BatchSyncRequest' => [
                'type' => 'object',
                'required' => ['mutations'],
                'properties' => [
                    'mutations' => [
                        'type' => 'array',
                        'description' => 'Array of client offline actions queued in the outbox table.',
                        'items' => [
                            'type' => 'object',
                            'required' => ['client_id', 'entity', 'action', 'entity_id', 'client_updated_at', 'payload'],
                            'properties' => [
                                'client_id' => ['type' => 'string', 'format' => 'uuid', 'description' => 'Unique client-generated mutation UUID to prevent re-processing.'],
                                'entity' => ['type' => 'string', 'enum' => ['account', 'transaction', 'category', 'budget', 'goal', 'debt', 'recurring', 'insight']],
                                'action' => ['type' => 'string', 'enum' => ['create', 'update', 'delete']],
                                'entity_id' => ['type' => 'string', 'format' => 'uuid', 'description' => 'Client-authoritative UUID for the entity.'],
                                'client_updated_at' => ['type' => 'string', 'format' => 'date-time', 'description' => 'Client timestamp for LWW conflict resolution.'],
                                'payload' => ['type' => 'object', 'description' => 'Mutation data payload'],
                            ],
                        ],
                    ],
                ],
            ],
            'BatchSyncResponse' => [
                'type' => 'object',
                'properties' => [
                    'success' => ['type' => 'boolean', 'example' => true],
                    'message' => ['type' => 'string', 'example' => 'Batch synchronization processed successfully.'],
                    'data' => [
                        'type' => 'object',
                        'properties' => [
                            'processed_count' => ['type' => 'integer', 'example' => 4],
                            'results' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'client_id' => ['type' => 'string', 'format' => 'uuid'],
                                        'server_id' => ['type' => 'string', 'format' => 'uuid'],
                                        'status' => ['type' => 'string', 'enum' => ['success', 'failed']],
                                        'error' => ['type' => ['string', 'null']],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ];
    }
}
