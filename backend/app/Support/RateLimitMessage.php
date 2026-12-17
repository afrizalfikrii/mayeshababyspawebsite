<?php

namespace App\Support;

/**
 * Formats HTTP 429 rate-limit cooldown durations into readable Indonesian text.
 */
class RateLimitMessage
{
    /**
     * Format cooldown duration in seconds into minutes (when >= 60s) or seconds.
     */
    public static function formatWaitDuration(int $seconds): string
    {
        $safeSeconds = max(1, $seconds);

        if ($safeSeconds >= 60) {
            $minutes = (int) ceil($safeSeconds / 60);
            return "sekitar {$minutes} menit";
        }

        return "{$safeSeconds} detik";
    }
}
