<?php

namespace App\Http\Requests;

use App\Models\Reservation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validation for admin-initiated reschedule.
 * Admin changes the date and start_time of an existing confirmed reservation
 * after coordinating with the customer (e.g., via WhatsApp).
 */
class AdminRescheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reservation_date' => ['required', 'date'],
            'start_time'       => ['required', 'date_format:H:i', Rule::in(Reservation::OFFICIAL_TIME_SLOTS)],
            'notes'            => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'reservation_date.required' => 'Tanggal baru wajib diisi.',
            'reservation_date.date'     => 'Format tanggal tidak valid.',
            'start_time.required'       => 'Jam baru wajib diisi.',
            'start_time.date_format'    => 'Format jam harus HH:MM (contoh: 13:00).',
            'start_time.in'             => 'Jam sesi penjadwalan ulang harus mengikuti slot operasional resmi klinik (08:30–11:30 dan 13:00–16:00 WIB).',
        ];
    }
}
