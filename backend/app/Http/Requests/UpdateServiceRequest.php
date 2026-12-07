<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'             => ['sometimes', 'string', 'max:100'],
            'description'      => ['sometimes', 'string', 'max:600'],
            'duration_minutes' => ['sometimes', 'integer', 'min:1', 'max:480'],
            'price'            => ['sometimes', 'numeric', 'min:0', 'max:99999999'],
            'is_active'        => ['sometimes', 'boolean'],
            'category'         => ['sometimes', 'string', Rule::in(['baby_and_kids', 'baby_kids_treatment', 'mom_treatment'])],
            'age_min_months'   => ['sometimes', 'integer', 'min:0', 'max:1200'],
            'age_max_months'   => ['sometimes', 'nullable', 'integer', 'min:0', 'max:1200'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $service  = $this->route('service');
            $category = $this->has('category')
                ? $this->input('category')
                : ($service?->category ?? 'baby_and_kids');
            $isActive = $this->has('is_active')
                ? filter_var($this->input('is_active'), FILTER_VALIDATE_BOOLEAN)
                : (bool) ($service?->is_active ?? true);
            $ageMin   = $this->has('age_min_months')
                ? $this->input('age_min_months')
                : ($service?->age_min_months ?? 0);
            $ageMax   = $this->has('age_max_months')
                ? $this->input('age_max_months')
                : $service?->age_max_months;

            if ($ageMin !== null && $ageMax !== null && (int) $ageMax < (int) $ageMin) {
                $validator->errors()->add('age_max_months', 'Usia maksimal harus lebih besar atau sama dengan usia minimal.');
            }

            if ($category !== 'mom_treatment' && $isActive) {
                if ($ageMin !== null && (int) $ageMin > 60) {
                    $validator->errors()->add('age_min_months', 'Usia minimal layanan bayi/anak maksimal 60 bulan (5 tahun).');
                }
                if ($ageMax !== null && (int) $ageMax > 60) {
                    $validator->errors()->add('age_max_months', 'Usia maksimal layanan bayi/anak maksimal 60 bulan (5 tahun).');
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'name.max'                 => 'Nama layanan maksimal 100 karakter.',
            'description.max'          => 'Deskripsi layanan maksimal 600 karakter.',
            'duration_minutes.integer' => 'Durasi layanan harus berupa angka menit.',
            'duration_minutes.min'     => 'Durasi layanan minimal 1 menit.',
            'duration_minutes.max'     => 'Durasi layanan maksimal 480 menit.',
            'price.numeric'            => 'Harga layanan harus berupa angka.',
            'price.min'                => 'Harga layanan tidak boleh bernilai negatif.',
            'price.max'                => 'Harga layanan maksimal Rp 99.999.999.',
            'category.in'              => 'Kategori layanan tidak valid.',
            'age_min_months.integer'   => 'Usia minimal harus berupa angka bulan.',
            'age_min_months.min'       => 'Usia minimal tidak boleh negatif.',
            'age_max_months.integer'   => 'Usia maksimal harus berupa angka bulan.',
            'age_max_months.min'       => 'Usia maksimal tidak boleh negatif.',
        ];
    }
}
