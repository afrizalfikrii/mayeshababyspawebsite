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
            'name'             => ['sometimes', 'string', 'max:255'],
            'description'      => ['sometimes', 'string'],
            'duration_minutes' => ['sometimes', 'integer', 'min:1'],
            'price'            => ['sometimes', 'numeric', 'min:0'],
            'is_active'        => ['sometimes', 'boolean'],
            'category'         => ['sometimes', 'string', Rule::in(['baby_and_kids', 'baby_kids_treatment', 'mom_treatment'])],
            'age_min_months'   => ['sometimes', 'integer', 'min:0', 'max:1200'],
            'age_max_months'   => ['sometimes', 'nullable', 'integer', 'min:0', 'max:1200'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $service = $this->route('service');
            $ageMin  = $this->has('age_min_months')
                ? $this->input('age_min_months')
                : ($service?->age_min_months ?? 0);
            $ageMax  = $this->has('age_max_months')
                ? $this->input('age_max_months')
                : $service?->age_max_months;

            if ($ageMin !== null && $ageMax !== null && (int) $ageMax < (int) $ageMin) {
                $validator->errors()->add('age_max_months', 'Usia maksimal harus lebih besar atau sama dengan usia minimal.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'name.max'                 => 'Nama layanan maksimal 255 karakter.',
            'duration_minutes.integer' => 'Durasi layanan harus berupa angka menit.',
            'duration_minutes.min'     => 'Durasi layanan minimal 1 menit.',
            'price.numeric'            => 'Harga layanan harus berupa angka.',
            'price.min'                => 'Harga layanan tidak boleh bernilai negatif.',
            'category.in'              => 'Kategori layanan tidak valid.',
            'age_min_months.integer'   => 'Usia minimal harus berupa angka bulan.',
            'age_min_months.min'       => 'Usia minimal tidak boleh negatif.',
            'age_max_months.integer'   => 'Usia maksimal harus berupa angka bulan.',
            'age_max_months.min'       => 'Usia maksimal tidak boleh negatif.',
        ];
    }
}
