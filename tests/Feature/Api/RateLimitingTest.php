<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RateLimitingTest extends TestCase
{
    use RefreshDatabase;

    public function test_auth_endpoints_are_rate_limited(): void
    {
        // 5 requests per minute allowed on api.auth
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'ratelimit@example.com',
                'password' => 'wrong-password',
            ]);
        }

        // 6th attempt should be blocked with 429
        $throttledResponse = $this->postJson('/api/v1/auth/login', [
            'email' => 'ratelimit@example.com',
            'password' => 'wrong-password',
        ]);

        $throttledResponse->assertStatus(429)
            ->assertJson([
                'success' => false,
                'message' => 'Too many requests. Please slow down and try again later.',
            ])
            ->assertHeader('Retry-After');
    }
}
