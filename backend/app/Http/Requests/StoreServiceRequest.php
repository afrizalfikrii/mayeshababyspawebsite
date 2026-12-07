<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'             => ['required', 'string', 'max:100'],
            'description'      => ['required', 'string', 'max:600'],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:480'],
            'price'            => ['required', 'numeric', 'min:0', 'max:99999999'],
            'is_active'        => ['sometimes', 'boolean'],
            'category'         => ['sometimes', 'string', Rule::in(['baby_and_kids', 'baby_kids_treatment', 'mom_treatment'])],
            'age_min_months'   => ['sometimes', 'integer', 'min:0', 'max:1200'],
            'age_max_months'   => ['sometimes', 'nullable', 'integer', 'min:0', 'max:1200'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $category = $this->input('category', 'baby_and_kids');
            $isActive = filter_var($this->input('is_active', true), FILTER_VALIDATE_BOOLEAN);
            $ageMin   = $this->input('age_min_months');
            $ageMax   = $this->input('age_max_months');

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
            'name.required'             => 'Nama layanan wajib diisi.',
            'name.max'                  => 'Nama layanan maksimal 100 karakter.',
            'description.required'      => 'Deskripsi layanan wajib diisi.',
            'description.max'           => 'Deskripsi layanan maksimal 600 karakter.',
            'duration_minutes.required' => 'Durasi layanan wajib diisi.',
            'duration_minutes.integer'  => 'Durasi layanan harus berupa angka menit.',
            'duration_minutes.min'      => 'Durasi layanan minimal 1 menit.',
            'duration_minutes.max'      => 'Durasi layanan maksimal 480 menit.',
            'price.required'            => 'Harga layanan wajib diisi.',
            'price.numeric'             => 'Harga layanan harus berupa angka.',
            'price.min'                 => 'Harga layanan tidak boleh bernilai negatif.',
            'price.max'                 => 'Harga layanan maksimal Rp 99.999.999.',
            'category.in'               => 'Kategori layanan tidak valid.',
            'age_min_months.integer'    => 'Usia minimal harus berupa angka bulan.',
            'age_min_months.min'        => 'Usia minimal tidak boleh negatif.',
            'age_max_months.integer'    => 'Usia maksimal harus berupa angka bulan.',
            'age_max_months.min'        => 'Usia maksimal tidak boleh negatif.',
        ];
    }
}
