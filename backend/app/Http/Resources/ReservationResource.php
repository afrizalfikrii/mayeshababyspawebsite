<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\URL;

class ReservationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $proofUrl = null;
        if ($this->payment_proof_path) {
            $user = $request->user();
            $canViewProof = $user && ($this->user_id === $user->id || $user->isAdmin());

            if ($canViewProof) {
                if (str_starts_with($this->payment_proof_path, 'http')) {
                    $proofUrl = $this->payment_proof_path;
                } else {
                    $proofUrl = URL::temporarySignedRoute(
                        'reservations.payment-proof',
                        now()->addMinutes(30),
                        [
                            'reservation' => $this->id,
                            'filename'    => basename($this->payment_proof_path),
                        ]
                    );
                }
            }
        }

        return [
            'id'                  => $this->id,
            'booking_code'        => $this->booking_code,
            'reservation_date'    => $this->reservation_date?->toDateString(),
            'start_time'          => $this->start_time,
            'end_time'            => $this->end_time,
            'total_price'         => (float) $this->total_price,
            'status'              => $this->status,
            'payment_proof_url'   => $proofUrl,
            'expires_at'          => $this->expires_at?->toISOString(),
            'baby_name'           => $this->baby_name,
            'baby_age'            => $this->baby_age !== null ? (int) $this->baby_age : null,
            'notes'               => $this->notes,
            'created_at'          => $this->created_at?->toISOString(),
            'updated_at'          => $this->updated_at?->toISOString(),
            'user'                => new UserResource($this->whenLoaded('user')),
            'service'             => new ServiceResource($this->whenLoaded('service')),
            'therapist'           => $this->relationLoaded('therapist') && $this->therapist
                ? [
                    'id'   => $this->therapist->id,
                    'name' => $this->therapist->name,
                  ]
                : null,
            'review'              => $this->relationLoaded('review') && $this->review
                ? [
                    'id'      => $this->review->id,
                    'rating'  => (int) $this->review->rating,
                    'comment' => $this->review->comment,
                  ]
                : null,
            'baby_id'             => $this->baby_id,
            'baby'                => $this->relationLoaded('baby') && $this->baby
                ? [
                    'id'         => $this->baby->id,
                    'name'       => $this->baby->name,
                    'birth_date' => $this->baby->birth_date->toDateString(),
                    'notes'      => $this->baby->notes,
                  ]
                : null,
            // Reschedule flag & count
            'is_rescheduled'      => $this->notes ? str_contains($this->notes, '[Rescheduled]') : false,
            'reschedule_count'    => (int) ($this->reschedule_count ?? 0),
            'delivery_address'    => $this->delivery_address,
        ];
    }
}
