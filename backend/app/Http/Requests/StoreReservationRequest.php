<?php

namespace App\Http\Requests;

use App\Models\Reservation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReservationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'service_id'       => ['required', 'integer', 'exists:services,id'],
            'reservation_date' => ['required', 'date', 'after_or_equal:today'],
            'start_time'       => ['required', 'date_format:H:i', Rule::in(Reservation::OFFICIAL_TIME_SLOTS)],
            'baby_id'          => ['nullable', 'integer', 'exists:babies,id'],
            'baby_name'        => ['nullable', 'string', 'max:60', 'regex:/^[a-zA-Z\s\'\.\-]+$/'],
            'baby_age'         => ['nullable', 'integer', 'min:0'],
            'notes'            => ['nullable', 'string', 'max:500'],
            'therapist_id'     => ['nullable', 'integer', 'exists:therapists,id'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'service_id.required'             => 'Pilihan layanan wajib dipilih.',
            'service_id.exists'               => 'Layanan yang dipilih tidak valid atau tidak ditemukan.',
            'reservation_date.required'       => 'Tanggal reservasi wajib dipilih.',
            'reservation_date.after_or_equal' => 'Tanggal reservasi minimal hari ini atau hari yang akan datang.',
            'start_time.required'             => 'Jam sesi reservasi wajib dipilih.',
            'start_time.date_format'          => 'Format jam harus dalam format JJ:MM (contoh: 09:00).',
            'start_time.in'                   => 'Jam sesi yang dipilih berada di luar slot operasional resmi klinik (08:30–11:30 dan 13:00–16:00 WIB).',
            'baby_id.exists'                  => 'Profil anak yang dipilih tidak valid.',
            'baby_name.max'                   => 'Nama anak maksimal 60 karakter.',
            'baby_name.regex'                 => 'Nama anak hanya boleh berisi huruf dan spasi (tidak boleh angka).',
            'baby_age.min'                    => 'Usia anak minimal 0 bulan.',
            'notes.max'                       => 'Catatan khusus maksimal 500 karakter.',
            'delivery_address.max'            => 'Alamat kunjungan maksimal 500 karakter.',
        ];
    }

    /**
     * Configure the validator instance with custom datetime validation.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if ($this->filled('reservation_date') && $this->filled('start_time')) {
                try {
                    $sessionDateTime = \Carbon\Carbon::createFromFormat(
                        'Y-m-d H:i',
                        "{$this->reservation_date} {$this->start_time}",
                        'Asia/Jakarta'
                    );

                    if ($sessionDateTime->lessThanOrEqualTo(\Carbon\Carbon::now('Asia/Jakarta'))) {
                        $validator->errors()->add(
                            'start_time',
                            'Jam sesi yang Anda pilih sudah lewat untuk hari ini. Silakan pilih jam atau tanggal berikutnya.'
                        );
                    }
                } catch (\Throwable $e) {
                    // Ignore format parsing exceptions (handled by date_format validation)
                }
            }
        });
    }
}
