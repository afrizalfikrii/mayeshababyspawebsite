<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminRescheduleRequest;
use App\Http\Requests\VerifyReservationRequest;
use App\Http\Resources\ReservationResource;
use App\Models\Reservation;
use App\Models\Therapist;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class ReservationController extends Controller
{
    /**
     * List reservations with validated filters and server-side pagination (admin).
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => [
                'nullable',
                'string',
                Rule::in([
                    Reservation::STATUS_PENDING,
                    Reservation::STATUS_WAITING_VERIFICATION,
                    Reservation::STATUS_CONFIRMED,
                    Reservation::STATUS_CANCELLED,
                    Reservation::STATUS_COMPLETED,
                ]),
            ],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ], [
            'status.in' => 'Filter status reservasi tidak valid.',
            'date.date_format' => 'Format filter tanggal harus YYYY-MM-DD.',
            'per_page.integer' => 'Parameter per_page harus berupa angka bulat.',
            'per_page.min' => 'Parameter per_page minimal 1.',
            'per_page.max' => 'Parameter per_page maksimal 100.',
            'page.integer' => 'Parameter page harus berupa angka bulat.',
            'page.min' => 'Parameter page minimal 1.',
        ]);

        // Lazy Cancellation: Cancel any expired pending reservations in the database first
        Reservation::expired()->update(['status' => Reservation::STATUS_CANCELLED]);

        $query = Reservation::with(['user', 'service', 'therapist', 'baby'])->latest();

        if (!empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (!empty($validated['date'])) {
            $query->whereDate('reservation_date', $validated['date']);
        }

        $perPage = (int) ($validated['per_page'] ?? 20);
        $paginator = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Seluruh data reservasi berhasil dimuat.',
            'data' => ReservationResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Get admin dashboard summary statistics.
     */
    public function stats(): JsonResponse
    {
        // Run lazy cancellation first so stats are accurate
        Reservation::expired()->update(['status' => Reservation::STATUS_CANCELLED]);

        $today = Carbon::now('Asia/Jakarta')->toDateString();

        $summary = Reservation::selectRaw(
            "COALESCE(SUM(CASE WHEN DATE(reservation_date) = ? AND status != ? THEN 1 ELSE 0 END), 0) as today_bookings,
             COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) as completed_sessions,
             COALESCE(SUM(CASE WHEN status IN (?, ?) THEN total_price ELSE 0 END), 0) as total_revenue",
            [
                $today,
                Reservation::STATUS_CANCELLED,
                Reservation::STATUS_COMPLETED,
                Reservation::STATUS_CONFIRMED,
                Reservation::STATUS_COMPLETED,
            ]
        )->first();

        $totalCustomers = \App\Models\User::where('role', 'customer')->count();

        return response()->json([
            'success' => true,
            'message' => 'Data statistik berhasil dimuat.',
            'data' => [
                'today_bookings' => (int) ($summary->today_bookings ?? 0),
                'total_customers' => $totalCustomers,
                'completed_sessions' => (int) ($summary->completed_sessions ?? 0),
                'total_revenue' => (float) ($summary->total_revenue ?? 0),
            ],
        ]);
    }

    /**
     * Verify or update reservation status (confirm, cancel, or complete).
     */
    public function verify(VerifyReservationRequest $request, Reservation $reservation): JsonResponse
    {
        try {
            $action = $request->action;

            if ($action === 'completed') {
                // Can only complete a confirmed reservation
                if ($reservation->status !== Reservation::STATUS_CONFIRMED) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Hanya reservasi yang sudah dikonfirmasi yang bisa diselesaikan.',
                        'data' => null,
                    ], 422);
                }
                $reservation->update(['status' => Reservation::STATUS_COMPLETED]);
            } elseif ($action === 'confirmed') {
                // Admin can manually confirm a pending/waiting reservation
                // (also used to bypass walk-in that was accidentally set to pending)
                if (
                    !in_array($reservation->status, [
                        Reservation::STATUS_WAITING_VERIFICATION,
                        Reservation::STATUS_PENDING,
                    ])
                ) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Hanya reservasi pending atau menunggu verifikasi yang bisa dikonfirmasi.',
                        'data' => null,
                    ], 422);
                }
                $reservation->update(['status' => Reservation::STATUS_CONFIRMED]);
            } else {
                // cancelled action
                if ($reservation->status === Reservation::STATUS_COMPLETED) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Reservasi yang sudah selesai tidak bisa dibatalkan.',
                        'data' => null,
                    ], 422);
                }
                $reservation->update(['status' => Reservation::STATUS_CANCELLED]);
            }

            return response()->json([
                'success' => true,
                'message' => "Status reservasi berhasil diperbarui menjadi {$reservation->status}.",
                'data' => new ReservationResource($reservation->load(['user', 'service', 'therapist', 'baby'])),
            ]);
        } catch (\Throwable $e) {
            Log::error('Admin failed to verify reservation', ['reservation_id' => $reservation->id, 'error' => $e->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'Gagal memperbarui status reservasi. Silakan coba lagi.',
                'data' => null,
            ], 500);
        }
    }

    /**
     * Reschedule an existing reservation to a new date and time.
     *
     * Flow:
     * 1. Customer contacts admin via WhatsApp to agree on a new schedule
     * 2. Admin inputs the new date/time in this form
     * 3. System checks capacity at the new slot (same enforcement as booking)
     * 4. If available, the reservation is updated with new date/time/therapist
     * 5. Status remains 'confirmed' — no need to re-verify payment
     *
     * POST /api/admin/reservations/{reservation}/reschedule
     */
    public function reschedule(AdminRescheduleRequest $request, Reservation $reservation): JsonResponse
    {
        if (
            $reservation->status === Reservation::STATUS_PENDING &&
            $reservation->expires_at &&
            $reservation->expires_at->isPast()
        ) {
            $reservation->update(['status' => Reservation::STATUS_CANCELLED]);

            return response()->json([
                'success' => false,
                'message' => 'Reservasi pending ini sudah melewati batas waktu pembayaran 15 menit dan dibatalkan otomatis.',
                'data' => null,
            ], 422);
        }

        // Only confirmed, waiting_verification, or pending reservations can be rescheduled
        if (
            !in_array($reservation->status, [
                Reservation::STATUS_CONFIRMED,
                Reservation::STATUS_PENDING,
                Reservation::STATUS_WAITING_VERIFICATION,
            ])
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Hanya reservasi aktif (belum selesai/dibatalkan) yang bisa direschedule.',
                'data' => null,
            ], 422);
        }

        try {
            Reservation::expired()->update(['status' => Reservation::STATUS_CANCELLED]);

            return DB::transaction(function () use ($request, $reservation): JsonResponse {
                // Load the service to recalculate end time
                $service = $reservation->service ?? $reservation->load('service')->service;
                $startTime = Carbon::createFromFormat('H:i', $request->start_time);
                $endTime = $startTime->copy()->addMinutes($service->duration_minutes);

                $newDate = $request->reservation_date;

                // Capacity check at the NEW slot (excluding this reservation itself)
                $totalActiveTherapists = Therapist::where('is_active', true)->count();

                if ($totalActiveTherapists === 0) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Tidak ada terapis aktif yang tersedia untuk penjadwalan ulang.',
                        'data' => null,
                    ], 409);
                }

                $overlappingReservations = Reservation::where('reservation_date', $newDate)
                    ->whereNotIn('status', [Reservation::STATUS_CANCELLED])
                    ->where('id', '!=', $reservation->id)  // Exclude current reservation
                    ->where('start_time', '<', $endTime->format('H:i:s'))
                    ->where('end_time', '>', $startTime->format('H:i:s'))
                    ->lockForUpdate()
                    ->get();

                $occupiedCount = $overlappingReservations->count();

                if ($occupiedCount >= $totalActiveTherapists) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Slot baru sudah penuh di tanggal ' . Carbon::parse($newDate)->format('d/m/Y') . ' jam ' . $request->start_time . '. Pilih waktu lain.',
                        'data' => null,
                    ], 409);
                }

                // Re-assign therapist for the new slot
                $assignedTherapistId = $reservation->therapist_id;

                // Check if the previously assigned therapist is still free at the new slot
                $isPreviousTherapistBusy = $overlappingReservations
                    ->where('therapist_id', $reservation->therapist_id)
                    ->isNotEmpty();

                if ($isPreviousTherapistBusy || !$assignedTherapistId) {
                    // Previous therapist is busy at new slot — auto-assign another
                    $busyTherapistIds = $overlappingReservations
                        ->pluck('therapist_id')
                        ->filter()
                        ->toArray();

                    $availableTherapist = Therapist::where('is_active', true)
                        ->whereNotIn('id', $busyTherapistIds)
                        ->orderBy('id')
                        ->first();

                    $assignedTherapistId = $availableTherapist?->id;
                }

                // Pertahankan status pembayaran sebelumnya agar reservasi belum lunas tidak otomatis menjadi confirmed
                $reservation->update([
                    'reservation_date' => $newDate,
                    'start_time' => $startTime->format('H:i:s'),
                    'end_time' => $endTime->format('H:i:s'),
                    'therapist_id' => $assignedTherapistId,
                    'notes' => $request->notes
                        ? ($reservation->notes ? $reservation->notes . ' | [Rescheduled]: ' . $request->notes : '[Rescheduled]: ' . $request->notes)
                        : ($reservation->notes && str_contains($reservation->notes, '[Rescheduled]') ? $reservation->notes : ($reservation->notes ? $reservation->notes . ' | [Rescheduled]' : '[Rescheduled]')),
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Reservasi berhasil direschedule ke ' . Carbon::parse($newDate)->translatedFormat('d F Y') . ' jam ' . $request->start_time . '.',
                    'data' => new ReservationResource($reservation->fresh()->load(['user', 'service', 'therapist', 'baby'])),
                ]);
            });
        } catch (\Throwable $e) {
            Log::error('Admin failed to reschedule reservation', ['reservation_id' => $reservation->id, 'error' => $e->getMessage()]);

            return response()->json([
                'success' => false,
                'message' => 'Gagal melakukan reschedule. Silakan coba lagi.',
                'data' => null,
            ], 500);
        }
    }
}
