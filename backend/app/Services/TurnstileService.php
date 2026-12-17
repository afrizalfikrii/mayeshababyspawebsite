<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Verifies Cloudflare Turnstile challenge tokens against the official siteverify API.
 */
class TurnstileService
{
    private const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    /**
     * Validate a Turnstile response token.
     */
    public function verify(?string $token, ?string $remoteIp = null): bool
    {
        $secretKey = (string) config('services.turnstile.secret_key', '');

        if ($secretKey === '') {
            if (app()->environment(['local', 'testing'])) {
                return true;
            }

            Log::error('Cloudflare Turnstile secret key is not configured in production.');
            return false;
        }

        if (! is_string($token) || trim($token) === '') {
            return false;
        }

        try {
            $payload = [
                'secret'   => $secretKey,
                'response' => trim($token),
            ];

            if ($remoteIp) {
                $payload['remoteip'] = $remoteIp;
            }

            $response = Http::asForm()
                ->timeout(10)
                ->post(self::VERIFY_URL, $payload);

            if (! $response->successful()) {
                Log::warning('Cloudflare Turnstile verification HTTP error', [
                    'status' => $response->status(),
                ]);
                return false;
            }

            $verified = $response->json('success') === true;

            if (! $verified) {
                Log::info('Cloudflare Turnstile verification rejected token', [
                    'error_codes' => $response->json('error-codes', []),
                ]);
            }

            return $verified;
        } catch (\Throwable $e) {
            Log::warning('Cloudflare Turnstile verification exception', [
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }
}
