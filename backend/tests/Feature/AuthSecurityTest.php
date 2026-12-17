<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class AuthSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        RateLimiter::clear('test-user@example.com|127.0.0.1');
    }

    public function test_honeypot_blocks_bot_registration_without_calling_turnstile(): void
    {
        config(['services.turnstile.secret_key' => '1x0000000000000000000000000000000AA']);
        Http::fake();

        $response = $this->postJson('/api/register', [
            'name'                  => 'Bot User',
            'email'                 => 'bot@example.com',
            'phone_number'          => '081234567890',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
            'website'               => 'https://spam-link.example',
            'cf_turnstile_response' => 'dummy-token',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['website']);

        $this->assertDatabaseMissing('users', ['email' => 'bot@example.com']);
        Http::assertNothingSent();
    }

    public function test_register_requires_and_verifies_turnstile_token_when_secret_configured(): void
    {
        config(['services.turnstile.secret_key' => '1x0000000000000000000000000000000AA']);

        Http::fake([
            'https://challenges.cloudflare.com/turnstile/v0/siteverify' => Http::sequence()
                ->push(['success' => false, 'error-codes' => ['invalid-input-response']], 200)
                ->push(['success' => true], 200),
        ]);

        // 1. Missing token -> 422
        $missing = $this->postJson('/api/register', [
            'name'                  => 'Bunda Uji',
            'email'                 => 'uji1@example.com',
            'phone_number'          => '081234567890',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
            'website'               => '',
        ]);
        $missing->assertStatus(422)
            ->assertJsonValidationErrors(['cf_turnstile_response']);

        // 2. Invalid token -> 422
        $invalid = $this->postJson('/api/register', [
            'name'                  => 'Bunda Uji',
            'email'                 => 'uji1@example.com',
            'phone_number'          => '081234567890',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
            'website'               => '',
            'cf_turnstile_response' => 'bad-token',
        ]);
        $invalid->assertStatus(422);
        $this->assertDatabaseMissing('users', ['email' => 'uji1@example.com']);

        // 3. Valid token -> 201 created
        $valid = $this->postJson('/api/register', [
            'name'                  => 'Bunda Uji',
            'email'                 => 'uji1@example.com',
            'phone_number'          => '081234567890',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
            'website'               => '',
            'cf_turnstile_response' => 'valid-token',
        ]);
        $valid->assertStatus(201);
        $this->assertDatabaseHas('users', ['email' => 'uji1@example.com']);
    }

    public function test_register_allows_local_or_testing_when_turnstile_secret_empty(): void
    {
        config(['services.turnstile.secret_key' => null]);

        $response = $this->postJson('/api/register', [
            'name'                  => 'Bunda Lokal',
            'email'                 => 'lokal@example.com',
            'phone_number'          => '081234567891',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
            'website'               => '',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('users', ['email' => 'lokal@example.com']);
    }

    public function test_register_rate_limit_blocks_after_five_attempts_in_60_minutes(): void
    {
        config(['services.turnstile.secret_key' => null]);

        for ($i = 1; $i <= 5; $i++) {
            $res = $this->postJson('/api/register', [
                'name'                  => "User {$i}",
                'email'                 => "rate{$i}@example.com",
                'phone_number'          => '081234567890',
                'password'              => 'password123',
                'password_confirmation' => 'password123',
            ]);
            $res->assertStatus(201);
        }

        $blocked = $this->postJson('/api/register', [
            'name'                  => 'User 6',
            'email'                 => 'rate6@example.com',
            'phone_number'          => '081234567890',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $blocked->assertStatus(429)
            ->assertJsonPath('success', false);

        $this->assertStringContainsString('menit', (string) $blocked->json('message'));
    }

    public function test_login_locks_account_after_five_failed_attempts_for_five_minutes(): void
    {
        User::factory()->create([
            'email'    => 'test-user@example.com',
            'password' => 'correct-password',
            'role'     => 'customer',
        ]);

        for ($i = 1; $i <= 5; $i++) {
            $res = $this->postJson('/api/login', [
                'email'    => 'test-user@example.com',
                'password' => 'wrong-password',
            ]);
            $res->assertStatus(422);
        }

        $locked = $this->postJson('/api/login', [
            'email'    => 'test-user@example.com',
            'password' => 'correct-password',
        ]);

        $locked->assertStatus(429)
            ->assertJsonPath('success', false);

        $this->assertStringContainsString('5 menit', (string) $locked->json('message'));
    }
}
