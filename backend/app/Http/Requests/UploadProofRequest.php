<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadProofRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'payment_proof' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'payment_proof.required' => 'Silakan unggah bukti pembayaran terlebih dahulu.',
            'payment_proof.file'     => 'File bukti pembayaran tidak valid.',
            'payment_proof.mimes'    => 'Format bukti pembayaran yang didukung hanya gambar (JPG, JPEG, PNG, WEBP) atau PDF.',
            'payment_proof.max'      => 'Ukuran file bukti pembayaran maksimal 2MB.',
        ];
    }
}
