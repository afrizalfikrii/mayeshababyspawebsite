<?php

namespace Tests\Feature;

use App\Models\Reservation;
use App\Models\Service;
use App\Models\Therapist;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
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

    public function test_sanctum_token_expiration_defaults_to_seven_days(): void
    {
        $this->assertSame(10080, config('sanctum.expiration'));
    }

    public function test_babies_show_route_is_disabled_and_does_not_throw_500(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $response = $this->getJson('/api/babies/999');

        // Without show() route, GET /api/babies/{id} matches PUT/PATCH/DELETE URI -> 405 JSON instead of 500 BadMethodCallException
        $this->assertContains($response->status(), [404, 405]);
    }

    public function test_booking_and_reschedule_reject_non_official_time_slots(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $admin    = User::factory()->create(['role' => 'admin']);
        $service  = Service::create([
            'name'             => 'Baby 0–1 Tahun',
            'description'      => 'Pijat lembut',
            'duration_minutes' => 30,
            'price'            => 35000,
            'is_active'        => true,
            'category'         => 'baby_and_kids',
            'age_min_months'   => 0,
            'age_max_months'   => 12,
        ]);
        Therapist::create(['name' => 'Terapis Susi', 'is_active' => true]);

        $futureDate = Carbon::now('Asia/Jakarta')->addDays(7)->toDateString();

        // 1. StoreReservationRequest rejects 02:00 and 12:15 (break/closed time)
        Sanctum::actingAs($customer);
        $badCreate = $this->postJson('/api/reservations', [
            'service_id'       => $service->id,
            'reservation_date' => $futureDate,
            'start_time'       => '02:00',
            'baby_name'        => 'Baby Test',
            'baby_age'         => 6,
        ]);
        $badCreate->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);

        // 2. Valid official slot succeeds
        $goodCreate = $this->postJson('/api/reservations', [
            'service_id'       => $service->id,
            'reservation_date' => $futureDate,
            'start_time'       => '09:30',
            'baby_name'        => 'Baby Test',
            'baby_age'         => 6,
        ]);
        $goodCreate->assertStatus(201);
        $reservationId = $goodCreate->json('data.id');

        // 3. Customer reschedule rejects non-official slot 12:15
        $badCustomerReschedule = $this->postJson("/api/reservations/{$reservationId}/reschedule", [
            'reservation_date' => $futureDate,
            'start_time'       => '12:15',
        ]);
        $badCustomerReschedule->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);

        // 4. Admin reschedule rejects non-official slot 23:00
        Sanctum::actingAs($admin);
        $badAdminReschedule = $this->postJson("/api/admin/reservations/{$reservationId}/reschedule", [
            'reservation_date' => $futureDate,
            'start_time'       => '23:00',
        ]);
        $badAdminReschedule->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);
    }
}
