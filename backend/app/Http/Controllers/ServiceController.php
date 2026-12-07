<?php

namespace App\Http\Controllers;

use App\Http\Resources\ServiceResource;
use App\Models\Service;
use App\Services\SupabaseStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ServiceController extends Controller
{
    public const CACHE_KEY_ACTIVE_SERVICES   = 'public_active_services_v1';
    public const CACHE_KEY_ACTIVE_THERAPISTS = 'public_active_therapists_v1';

    /**
     * List all active services (public endpoint — cached on file store for fast response).
     */
    public function index(): JsonResponse
    {
        try {
            $services = Cache::store('file')->remember(
                self::CACHE_KEY_ACTIVE_SERVICES,
                300,
                fn () => Service::active()->orderBy('name')->get()
            );
        } catch (\Throwable) {
            $services = Service::active()->orderBy('name')->get();
        }

        return response()->json([
            'success' => true,
            'message' => 'Daftar layanan berhasil dimuat.',
            'data'    => ServiceResource::collection($services),
        ]);
    }

    /**
     * Lightweight keep-alive endpoint for Render, TiDB Cloud, and Supabase Storage.
     */
    public function keepAlive(): JsonResponse
    {
        $dbOk       = false;
        $supabaseOk = false;

        try {
            DB::select('SELECT 1');
            $dbOk = true;
        } catch (\Throwable) {
        }

        try {
            $supabaseOk = app(SupabaseStorageService::class)->ping();
        } catch (\Throwable) {
        }

        return response()->json([
            'success'  => true,
            'database' => $dbOk,
            'supabase' => $supabaseOk,
        ]);
    }

    /**
     * List active therapists.
     */
    public function therapists(): JsonResponse
    {
        try {
            $therapists = Cache::store('file')->remember(
                self::CACHE_KEY_ACTIVE_THERAPISTS,
                300,
                fn () => \App\Models\Therapist::where('is_active', true)->orderBy('name')->get()
            );
        } catch (\Throwable) {
            $therapists = \App\Models\Therapist::where('is_active', true)->orderBy('name')->get();
        }

        return response()->json([
            'success' => true,
            'message' => 'Daftar terapis berhasil dimuat.',
            'data'    => $therapists,
        ]);
    }
}
