<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Model data reservasi layanan Mayesha Baby Spa.
 *
 * @property int $id
 * @property string $booking_code
 * @property int $user_id
 * @property int $service_id
 * @property \Illuminate\Support\Carbon|null $reservation_date
 * @property string|null $start_time
 * @property string|null $end_time
 * @property string|float $total_price
 * @property string|null $payment_proof_path
 * @property string $status
 * @property \Illuminate\Support\Carbon|null $expires_at
 * @property string|null $baby_name
 * @property int|null $baby_age
 * @property string|null $notes
 * @property int $reschedule_count
 * @property string|null $delivery_address
 * @property int|null $therapist_id
 * @property int|null $baby_id
 * @property-read \App\Models\User $user
 * @property-read \App\Models\Service|null $service
 * @property-read \App\Models\Therapist|null $therapist
 * @property-read \App\Models\Baby|null $baby
 */
class Reservation extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'booking_code',
        'user_id',
        'service_id',
        'reservation_date',
        'start_time',
        'end_time',
        'total_price',
        'payment_proof_path',
        'status',
        'expires_at',
        'baby_name',
        'baby_age',
        'notes',
        'reschedule_count',
        'delivery_address',
        'therapist_id',
        'baby_id',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'reservation_date' => 'date',
        'total_price'      => 'decimal:2',
        'expires_at'       => 'datetime',
        'baby_age'         => 'integer',
        'reschedule_count' => 'integer',
    ];

    /**
     * Reservation status constants.
     */
    const STATUS_PENDING              = 'pending';
    const STATUS_WAITING_VERIFICATION = 'waiting_verification';
    const STATUS_CONFIRMED            = 'confirmed';
    const STATUS_CANCELLED            = 'cancelled';
    const STATUS_COMPLETED            = 'completed';

    /**
     * Batas maksimal perubahan jadwal mandiri oleh pelanggan per reservasi.
     */
    public const MAX_CUSTOMER_RESCHEDULES = 2;

    /**
     * Jam operasional slot sesi resmi klinik (08:30–16:30 WIB, istirahat 12:00–13:00 WIB).
     *
     * @var list<string>
     */
    public const OFFICIAL_TIME_SLOTS = [
        '08:30',
        '09:30',
        '10:30',
        '11:30',
        '13:00',
        '14:00',
        '15:00',
        '16:00',
    ];

    /**
     * Get the user who made the reservation.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the service for this reservation.
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /**
     * Get the therapist assigned to this reservation.
     */
    public function therapist(): BelongsTo
    {
        return $this->belongsTo(Therapist::class);
    }

    /**
     * Get the review left for this reservation.
     */
    public function review(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Review::class);
    }

    /**
     * Get the baby profile assigned to this reservation.
     */
    public function baby(): BelongsTo
    {
        return $this->belongsTo(Baby::class);
    }

    /**
     * Scope: only non-cancelled reservations.
     */
    public function scopeActive($query)
    {
        return $query->where('status', '!=', self::STATUS_CANCELLED);
    }

    /**
     * Scope: only pending and expired reservations.
     */
    public function scopeExpired($query)
    {
        return $query->where('status', self::STATUS_PENDING)
                     ->where('expires_at', '<', now());
    }
}
