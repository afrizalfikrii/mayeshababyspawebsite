<?php

namespace Tests\Feature;

use App\Models\Reservation;
use App\Models\Service;
use App\Models\Therapist;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
    }

    private function createActiveServiceAndTherapist(): array
    {
        $service = Service::create([
            'name'             => 'Baby 0–1 Tahun',
            'description'      => 'Pijat lembut',
            'duration_minutes' => 30,
            'price'            => 35000,
            'is_active'        => true,
            'category'         => 'baby_and_kids',
            'age_min_months'   => 0,
            'age_max_months'   => 12,
        ]);
        $therapist = Therapist::create(['name' => 'Terapis Susi', 'is_active' => true]);

        return [$service, $therapist];
    }

    public function test_sanctum_token_expiration_defaults_to_seven_days(): void
    {
        $this->assertSame(10080, config('sanctum.expiration'));
    }

    public function test_babies_show_route_is_disabled_and_does_not_throw_500(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/babies/999');

        $this->assertContains($response->status(), [404, 405]);
    }

    public function test_booking_and_reschedule_reject_non_official_time_slots(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $admin    = User::factory()->create(['role' => 'admin']);
        [$service] = $this->createActiveServiceAndTherapist();

        $futureDate = Carbon::now('Asia/Jakarta')->addDays(7)->toDateString();

        // 1. StoreReservationRequest rejects 02:00
        Sanctum::actingAs($customer);
        $this->postJson('/api/reservations', [
            'service_id'       => $service->id,
            'reservation_date' => $futureDate,
            'start_time'       => '02:00',
            'baby_name'        => 'Baby Test',
            'baby_age'         => 6,
        ])->assertStatus(422)->assertJsonValidationErrors(['start_time']);

        // 2. Valid official slot succeeds
        $goodCreate = $this->postJson('/api/reservations', [
            'service_id'       => $service->id,
            'reservation_date' => $futureDate,
            'start_time'       => '09:30',
            'baby_name'        => 'Baby Test',
            'baby_age'         => 6,
        ])->assertStatus(201);
        $reservationId = $goodCreate->json('data.id');

        // 3. Customer reschedule rejects break time 12:15
        $this->postJson("/api/reservations/{$reservationId}/reschedule", [
            'reservation_date' => $futureDate,
            'start_time'       => '12:15',
        ])->assertStatus(422)->assertJsonValidationErrors(['start_time']);

        // 4. Admin reschedule rejects closed hour 23:00
        Sanctum::actingAs($admin);
        $this->postJson("/api/admin/reservations/{$reservationId}/reschedule", [
            'reservation_date' => $futureDate,
            'start_time'       => '23:00',
        ])->assertStatus(422)->assertJsonValidationErrors(['start_time']);
    }

    public function test_payment_proof_stored_on_private_local_disk_and_served_only_via_signed_url(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $customer = User::factory()->create(['role' => 'customer']);
        [$service, $therapist] = $this->createActiveServiceAndTherapist();

        $reservation = Reservation::create([
            'booking_code'     => 'BSP-20261225-PRIV1',
            'user_id'          => $customer->id,
            'service_id'       => $service->id,
            'therapist_id'     => $therapist->id,
            'reservation_date' => Carbon::now('Asia/Jakarta')->addDays(5)->toDateString(),
            'start_time'       => '09:30:00',
            'end_time'         => '10:00:00',
            'total_price'      => 35000,
            'status'           => Reservation::STATUS_PENDING,
            'expires_at'       => now()->addMinutes(15),
            'baby_name'        => 'Baby Privat',
            'baby_age'         => 5,
        ]);

        Sanctum::actingAs($customer);
        $file = UploadedFile::fake()->image('bukti-qris.png', 200, 200);

        $uploadRes = $this->postJson("/api/reservations/{$reservation->id}/upload-proof", [
            'payment_proof' => $file,
        ]);

        $uploadRes->assertStatus(200);
        $reservation->refresh();

        $this->assertNotNull($reservation->payment_proof_path);
        Storage::disk('local')->assertExists($reservation->payment_proof_path);
        Storage::disk('public')->assertMissing($reservation->payment_proof_path);

        $signedUrl = $uploadRes->json('data.payment_proof_url');
        $this->assertStringContainsString('signature=', $signedUrl);
        $this->assertStringContainsString('expires=', $signedUrl);

        // 1. Signed URL works cleanly (even without Bearer header, for <img> / PDF browser preview)
        $parsed = parse_url($signedUrl);
        $relativeSigned = $parsed['path'] . '?' . $parsed['query'];
        $this->get($relativeSigned)
            ->assertStatus(200)
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        // 2. Unsigned or tampered URL is rejected with 403
        $this->get("/api/reservations/{$reservation->id}/payment-proof/" . basename($reservation->payment_proof_path))
            ->assertStatus(403);
        $this->get($relativeSigned . 'tampered')
            ->assertStatus(403);

        // 3. Expired signed URL is rejected with 403
        $expiredUrl = URL::temporarySignedRoute(
            'reservations.payment-proof',
            now()->subMinute(),
            [
                'reservation' => $reservation->id,
                'filename'    => basename($reservation->payment_proof_path),
            ]
        );
        $expParsed = parse_url($expiredUrl);
        $this->get($expParsed['path'] . '?' . $expParsed['query'])->assertStatus(403);
    }

    public function test_legacy_public_disk_payment_proof_remains_readable_via_signed_url(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $customer = User::factory()->create(['role' => 'customer']);
        [$service, $therapist] = $this->createActiveServiceAndTherapist();

        $legacyFile = UploadedFile::fake()->create('legacy-proof.pdf', 50, 'application/pdf');
        $legacyPath = $legacyFile->store('payment-proofs', 'public');

        $reservation = Reservation::create([
            'booking_code'       => 'BSP-20261225-LEG01',
            'user_id'            => $customer->id,
            'service_id'         => $service->id,
            'therapist_id'       => $therapist->id,
            'reservation_date'   => Carbon::now('Asia/Jakarta')->addDays(6)->toDateString(),
            'start_time'         => '10:30:00',
            'end_time'           => '11:00:00',
            'total_price'        => 35000,
            'status'             => Reservation::STATUS_WAITING_VERIFICATION,
            'payment_proof_path' => $legacyPath,
            'baby_name'          => 'Baby Legacy',
            'baby_age'           => 8,
        ]);

        Sanctum::actingAs($customer);
        $listRes = $this->getJson('/api/reservations')->assertStatus(200);
        $proofUrl = $listRes->json('data.0.payment_proof_url');

        $this->assertMatchesRegularExpression('/\.pdf(\?|$)/i', $proofUrl);

        $parsed = parse_url($proofUrl);
        $this->get($parsed['path'] . '?' . $parsed['query'])->assertStatus(200);
    }

    public function test_customer_reschedule_is_limited_to_two_attempts_while_admin_is_unrestricted(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $admin    = User::factory()->create(['role' => 'admin']);
        [$service, $therapist] = $this->createActiveServiceAndTherapist();

        $baseDate = Carbon::now('Asia/Jakarta')->addDays(8);
        $reservation = Reservation::create([
            'booking_code'     => 'BSP-20261226-RES01',
            'user_id'          => $customer->id,
            'service_id'       => $service->id,
            'therapist_id'     => $therapist->id,
            'reservation_date' => $baseDate->toDateString(),
            'start_time'       => '08:30:00',
            'end_time'         => '09:00:00',
            'total_price'      => 35000,
            'status'           => Reservation::STATUS_CONFIRMED,
            'baby_name'        => 'Baby Reschedule',
            'baby_age'         => 6,
        ]);

        Sanctum::actingAs($customer);

        // Attempt 1 -> 200
        $this->postJson("/api/reservations/{$reservation->id}/reschedule", [
            'reservation_date' => $baseDate->copy()->addDay()->toDateString(),
            'start_time'       => '09:30',
        ])->assertStatus(200)->assertJsonPath('data.reschedule_count', 1);

        // Attempt 2 -> 200
        $this->postJson("/api/reservations/{$reservation->id}/reschedule", [
            'reservation_date' => $baseDate->copy()->addDays(2)->toDateString(),
            'start_time'       => '10:30',
        ])->assertStatus(200)->assertJsonPath('data.reschedule_count', 2);

        // Attempt 3 -> 422 blocked
        $this->postJson("/api/reservations/{$reservation->id}/reschedule", [
            'reservation_date' => $baseDate->copy()->addDays(3)->toDateString(),
            'start_time'       => '13:00',
        ])->assertStatus(422);

        // Admin reschedule still succeeds
        Sanctum::actingAs($admin);
        $this->postJson("/api/admin/reservations/{$reservation->id}/reschedule", [
            'reservation_date' => $baseDate->copy()->addDays(4)->toDateString(),
            'start_time'       => '14:00',
        ])->assertStatus(200);
    }

    public function test_admin_reservations_validates_filters_and_paginates(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $admin    = User::factory()->create(['role' => 'admin']);
        [$service, $therapist] = $this->createActiveServiceAndTherapist();

        for ($i = 1; $i <= 3; $i++) {
            Reservation::create([
                'booking_code'     => "BSP-20261227-PG00{$i}",
                'user_id'          => $customer->id,
                'service_id'       => $service->id,
                'therapist_id'     => $therapist->id,
                'reservation_date' => Carbon::now('Asia/Jakarta')->addDays(10 + $i)->toDateString(),
                'start_time'       => '09:30:00',
                'end_time'         => '10:00:00',
                'total_price'      => 35000,
                'status'           => Reservation::STATUS_CONFIRMED,
                'baby_name'        => "Baby {$i}",
                'baby_age'         => 6,
            ]);
        }

        Sanctum::actingAs($admin);

        // Invalid status & date -> 422
        $this->getJson('/api/admin/reservations?status=invalid_status')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['status']);

        $this->getJson('/api/admin/reservations?date=17-12-2026')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['date']);

        $this->getJson('/api/admin/reservations?per_page=150')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['per_page']);

        // Valid paginated response
        $this->getJson('/api/admin/reservations?status=confirmed&per_page=2&page=1')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.total', 3);
    }

    public function test_cors_has_no_wildcard_and_trusted_proxies_and_customer_throttles_configured(): void
    {
        $allowedOrigins = config('cors.allowed_origins');
        $this->assertIsArray($allowedOrigins);
        $this->assertNotEmpty($allowedOrigins);
        $this->assertNotContains('*', $allowedOrigins);

        $trustedProxies = config('trustedproxy.proxies');
        $this->assertNotSame('*', $trustedProxies);

        // Verify throttle middleware is attached to customer endpoints
        $routes = Route::getRoutes();
        $this->assertStringContainsString(
            'throttle:10,1',
            implode('|', $routes->getByAction('App\Http\Controllers\ReservationController@reschedule')?->gatherMiddleware() ?? [])
        );
        $this->assertStringContainsString(
            'throttle:10,1',
            implode('|', $routes->getByAction('App\Http\Controllers\ReviewController@store')?->gatherMiddleware() ?? [])
        );
        $this->assertStringContainsString(
            'throttle:20,1',
            implode('|', $routes->getByAction('App\Http\Controllers\BabyController@index')?->gatherMiddleware() ?? [])
        );
        $this->assertStringContainsString(
            'throttle:20,1',
            implode('|', $routes->getByAction('App\Http\Controllers\RecommendationController@index')?->gatherMiddleware() ?? [])
        );
    }
}
