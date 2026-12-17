<?php

namespace App\Services;

use App\Models\Reservation;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * RecommendationService — Content-Based Filtering (CBF)
 *
 * Algoritma:
 * 1. Setiap layanan direpresentasikan sebagai feature vector:
 *    [one-hot kategori (3 dim)] + [one-hot bucket usia (4 dim)] + [harga ternormalisasi (1 dim)]
 *    Total: 8 dimensi
 *
 * 2. Profil preferensi pelanggan = rata-rata vektor dari semua layanan
 *    yang pernah dipesan (status: completed atau confirmed).
 *
 * 3. Cosine Similarity antara profil pelanggan dan setiap layanan kandidat.
 *
 * 4. Cold start: jika pelanggan belum punya riwayat, tampilkan layanan terpopuler
 *    (best seller) yang rentang usianya mencakup usia bayi pada profil anak.
 *    Jika profil anak belum diisi, tampilkan layanan terpopuler secara umum.
 */
class RecommendationService
{
    // =========================================================================
    // [TAG 1] KATEGORI LAYANAN (Dimensi 0–2 pada Feature Vector)
    // =========================================================================
    // Urutan indeks tetap untuk one-hot encoding:
    // - [0] baby_and_kids       : Spa & perawatan rutin bayi/anak sehat
    // - [1] baby_kids_treatment : Terapi keluhan anak & tindakan khusus
    // - [2] mom_treatment       : Perawatan khusus ibu (hamil, laktasi, nifas, dll.)
    private const CATEGORIES = [
        'baby_and_kids',        // index 0
        'baby_kids_treatment',  // index 1
        'mom_treatment',        // index 2
    ];

    // =========================================================================
    // [TAG 2] STRATEGI COLD START (Pelanggan Baru Tanpa Riwayat)
    // =========================================================================
    public const COLD_START_AGE_BASED = 'age_based'; // Best seller disaring sesuai usia anak
    public const COLD_START_GENERAL   = 'general';   // Best seller umum (jika profil anak kosong)

    /** null = bukan cold start (menggunakan perhitungan CBF + Cosine Similarity) */
    public ?string $coldStartType = null;

    // =========================================================================
    // [TAG 3] BUCKET USIA DALAM BULAN (Dimensi 3–6 pada Feature Vector)
    // =========================================================================
    // `null` pada batas atas berarti "dewasa / tanpa batas atas".
    // Anak dilayani s.d. usia 5 tahun (60 bulan); layanan ibu dimulai ≥ 18 tahun (216 bulan).
    private const AGE_BUCKETS = [
        [0,   12],   // index 3: Bayi 0–1 tahun (0–12 bulan)
        [13,  36],   // index 4: Batita 1–3 tahun (13–36 bulan)
        [37,  60],   // index 5: Balita 3–5 tahun (37–60 bulan)
        [216, null], // index 6: Dewasa / Ibu (≥ 18 tahun)
    ];

    // =========================================================================
    // [TAG 4] KONFIGURASI DIMENSI VEKTOR (Total 8 Dimensi)
    // =========================================================================
    private const DIMENSIONS  = 8; // 3 kategori + 4 bucket usia + 1 harga ternormalisasi
    private const PRICE_INDEX = 7; // index 7: harga ternormalisasi min-max (0.0 – 1.0)

    // =========================================================================
    // [TAG 5] TAG KATA KUNCI KLINIS (Business Rule Filtering)
    // =========================================================================
    // Tag ini dipakai untuk mengenali kelompok layanan secara klinis agar
    // rekomendasi CBF tidak hanya mirip secara matematis, tetapi juga aman.
    private const TAG_ELECTIVE_PROCEDURE = ['tindik'];                               // Tindakan elektif satu kali
    private const TAG_COMPLAINT_MASSAGE  = ['pijat'];                                // Pijat keluhan (dalam baby_kids_treatment)
    private const TAG_CORE_RECOVERY      = ['uap', 'nebulizer', 'sinar', 'infrared']; // Terapi pemulihan utama pasca-keluhan
    private const TAG_SUPPORT_RECOVERY   = ['tapping'];                              // Terapi pemulihan pendukung tambahan
    private const TAG_NON_THERAPY        = ['tindik', 'potong kuku'];                // Tindakan non-terapi (grooming/elektif)

    // Tag khusus fase maternal (dalam kategori mom_treatment):
    private const TAG_MOM_POSTPARTUM     = ['laktasi', 'nifas'];                     // Fase menyusui / pascamelahirkan
    private const TAG_MOM_PRENATAL       = ['hamil'];                                // Fase kehamilan (prenatal)
    private const TAG_MOM_BODY_MASSAGE   = ['pijat', 'mom spa'];                     // Pijat tubuh ibu (hindari pengulangan berlebih)

    /**
     * Bangun feature vector 8 dimensi untuk sebuah layanan.
     *
     * Dimensi:
     * [0]   kategori: baby_and_kids
     * [1]   kategori: baby_kids_treatment
     * [2]   kategori: mom_treatment
     * [3]   usia: 0–1 tahun
     * [4]   usia: 1–3 tahun
     * [5]   usia: 3–5 tahun
     * [6]   usia: dewasa
     * [7]   harga ternormalisasi (0–1)
     *
     * @return float[]
     */
    public function buildFeatureVector(Service $service, float $maxPrice, float $minPrice): array
    {
        $vector = array_fill(0, self::DIMENSIONS, 0.0);

        // --- One-hot encoding: kategori (dimensi 0–2) ---
        $categoryIndex = array_search($service->category, self::CATEGORIES, true);
        if ($categoryIndex !== false) {
            $vector[$categoryIndex] = 1.0;
        }

        // --- One-hot encoding: bucket usia (dimensi 3–6) ---
        $ageMin = $service->age_min_months ?? 0;
        $ageMax = $service->age_max_months; // null = dewasa

        foreach (self::AGE_BUCKETS as $i => $bucket) {
            [$bucketMin, $bucketMax] = $bucket;

            // Layanan "masuk" bucket ini jika rentang usianya overlap
            $serviceMax   = $ageMax ?? PHP_INT_MAX;
            $bucketMaxVal = $bucketMax ?? PHP_INT_MAX;

            if ($ageMin <= $bucketMaxVal && $serviceMax >= $bucketMin) {
                $vector[3 + $i] = 1.0;
            }
        }

        // --- Normalisasi harga (dimensi 7) ---
        $priceRange    = $maxPrice - $minPrice;
        $vector[self::PRICE_INDEX] = $priceRange > 0
            ? ($service->price - $minPrice) / $priceRange
            : 0.5; // semua harga sama → posisi tengah

        return $vector;
    }

    /**
     * Hitung Cosine Similarity antara dua vektor numerik.
     *
     * cosine_similarity(A, B) = (A · B) / (‖A‖ × ‖B‖)
     * Nilai: 0 (tidak mirip) hingga 1 (identik)
     */
    public function cosineSimilarity(array $vectorA, array $vectorB): float
    {
        $dotProduct = 0.0;
        $normA      = 0.0;
        $normB      = 0.0;

        foreach ($vectorA as $i => $a) {
            $b           = $vectorB[$i] ?? 0.0;
            $dotProduct += $a * $b;
            $normA      += $a ** 2;
            $normB      += $b ** 2;
        }

        $normA = sqrt($normA);
        $normB = sqrt($normB);

        if ($normA == 0.0 || $normB == 0.0) {
            return 0.0;
        }

        return $dotProduct / ($normA * $normB);
    }

    /**
     * Bangun vektor profil preferensi pelanggan.
     *
     * Profil = rata-rata vektor dari semua layanan yang pernah dipesan
     * (dengan status completed atau confirmed).
     *
     * @param  Collection<int, Reservation> $reservations
     * @return float[]
     */
    public function buildCustomerProfile(Collection $reservations, float $maxPrice, float $minPrice): array
    {
        $profile    = array_fill(0, self::DIMENSIONS, 0.0);
        $count      = 0;

        foreach ($reservations as $reservation) {
            if (!$reservation->service) {
                continue;
            }
            $vector = $this->buildFeatureVector($reservation->service, $maxPrice, $minPrice);
            foreach ($vector as $i => $val) {
                $profile[$i] += $val;
            }
            $count++;
        }

        if ($count === 0) {
            return $profile;
        }

        // Rata-rata
        return array_map(fn($v) => $v / $count, $profile);
    }

    /**
     * Hasilkan Top-N rekomendasi layanan untuk seorang pelanggan (User).
     *
     * Alur:
     * 1. Ambil riwayat reservasi (confirmed/completed) beserta layanannya.
     * 2. Jika kosong → cold start (layanan terpopuler).
     * 3. Bangun profil pelanggan dari riwayat tersebut.
     * 4. Hitung cosine similarity profil vs. semua layanan aktif yang BELUM dipesan.
     * 5. Urutkan descending, ambil Top-N.
     *
     * @return Collection<int, Service>  koleksi Service dengan atribut tambahan `similarity_score`
     */
    public function recommend(User $user, int $topN = 3): Collection
    {
        $this->coldStartType = null;

        // ── TAHAP 1: Ambil Riwayat Reservasi Valid (Confirmed / Completed) ───
        $history = $user->reservations()
            ->whereIn('status', [
                Reservation::STATUS_CONFIRMED,
                Reservation::STATUS_COMPLETED,
            ])
            ->with('service')
            ->get();

        // ── TAHAP 2: Penanganan Cold Start (Pelanggan Belum Punya Riwayat) ───
        if ($history->isEmpty()) {
            return $this->fallbackPopularServices($user, $topN);
        }

        // ── TAHAP 3: Persiapan Kandidat & Rentang Normalisasi Harga ──────────
        $allServices = Service::active()->get();

        // Rentang harga global seluruh layanan aktif untuk normalisasi min-max (dimensi ke-8)
        $maxPrice = (float) $allServices->max('price');
        $minPrice = (float) $allServices->min('price');

        // Filter 3a: Kecualikan layanan yang sudah pernah dipesan pelanggan ini
        $bookedServiceIds = $history->pluck('service_id')->unique()->toArray();
        $candidates       = $allServices->whereNotIn('id', $bookedServiceIds)->values();

        // Filter 3b: Filter Kesesuaian Usia Anak (berdasarkan tanggal lahir pada profil anak)
        // Layanan anak yang usianya tidak masuk rentang disaring; layanan ibu tetap disertakan.
        $babyAges = $this->getUserBabyAges($user);
        if ($babyAges->isNotEmpty()) {
            $eligibleCandidates = $candidates->filter(function (Service $service) use ($babyAges) {
                if ($service->category === 'mom_treatment' || ($service->age_min_months !== null && $service->age_min_months >= 216)) {
                    return true;
                }

                foreach ($babyAges as $age) {
                    $minOk = $service->age_min_months === null || $service->age_min_months <= $age;
                    $maxOk = $service->age_max_months === null || $service->age_max_months >= $age;
                    if ($minOk && $maxOk) {
                        return true;
                    }
                }

                return false;
            })->values();

            $hasEligibleChildService = $eligibleCandidates->contains(
                fn(Service $service) => $service->category !== 'mom_treatment'
                    && ($service->age_min_months === null || $service->age_min_months < 216)
            );

            if ($hasEligibleChildService && $eligibleCandidates->count() >= $topN) {
                $candidates = $eligibleCandidates;
            }
        }

        // Filter 3c: Business Rule Filtering (4 Aturan Klinis Mitra Mayesha Baby Spa)
        $candidates = $this->applyClinicalDomainFilter($candidates, $history, $topN);

        // ── TAHAP 4: Bangun Vektor Profil Pelanggan (Rata-Rata Vektor Riwayat) ──
        $customerProfile = $this->buildCustomerProfile($history, $maxPrice, $minPrice);

        // ── TAHAP 5: Hitung Cosine Similarity & Ambil Top-N Layanan Terbaik ──
        $scored = $candidates->map(function (Service $service) use ($customerProfile, $maxPrice, $minPrice) {
            $serviceVector             = $this->buildFeatureVector($service, $maxPrice, $minPrice);
            $service->similarity_score = $this->cosineSimilarity($customerProfile, $serviceVector);
            return $service;
        });

        return $scored
            ->sortByDesc('similarity_score')
            ->take($topN)
            ->values();
    }

    /**
     * Penyaringan Berbasis Aturan Klinis Mitra (Business Rule Filtering).
     *
     * Terdiri dari 4 aturan utama hasil validasi dengan mitra (Bidan Mayesha Baby Spa):
     * [ATURAN 1] Kecualikan tindakan elektif satu kali (tag: TAG_ELECTIVE_PROCEDURE -> Tindik).
     * [ATURAN 2] Penyesuaian fase maternal (ibu hamil vs pascamelahirkan/menyusui).
     * [ATURAN 3] Riwayat bayi sehat (tanpa keluhan) -> kecualikan layanan terapi keluhan & pemulihan.
     * [ATURAN 4] Sesi terakhir berupa terapi keluhan -> prioritaskan layanan pemulihan (Sinar/Uap/Nebulizer);
     *            jika sudah kembali spa rutin -> kecualikan pengulangan pijat keluhan & non-terapi.
     */
    private function applyClinicalDomainFilter(Collection $candidates, Collection $history, int $topN): Collection
    {
        // [ATURAN 1] Kecualikan layanan elektif satu kali (Tindik) selama kandidat lain ≥ Top-N
        $withoutElective = $candidates
            ->reject(fn(Service $s) => $this->isElectiveOneTimeProcedure($s))
            ->values();
        if ($withoutElective->count() >= $topN) {
            $candidates = $withoutElective;
        }

        // Cari reservasi paling akhir secara kronologis (tanggal, jam, lalu ID)
        $latestReservation = $history
            ->filter(fn(Reservation $res) => $res->service !== null)
            ->sortByDesc(fn(Reservation $res) => sprintf(
                '%s %s %010d',
                $res->reservation_date ? $res->reservation_date->format('Y-m-d') : '',
                (string) ($res->start_time ?? '00:00:00'),
                (int) $res->id
            ))
            ->first();

        // [ATURAN 2] Saring kesesuaian fase perawatan ibu (Mom Treatment)
        $candidates = $this->applyMaternalClinicalFilter($candidates, $latestReservation?->service, $history, $topN);

        // Cek apakah pelanggan pernah memesan pijat keluhan anak (tag: TAG_COMPLAINT_MASSAGE)
        $hasTherapeuticComplaintHistory = $history->contains(
            fn(Reservation $res) => $res->service && $this->isTherapeuticComplaintMassage($res->service)
        );

        // [ATURAN 3] Pelanggan tanpa riwayat keluhan sakit (murni spa/relaksasi rutin)
        if (! $hasTherapeuticComplaintHistory) {
            // Singkirkan pijat keluhan & terapi pemulihan inti agar bayi sehat hanya ditawari spa sehat/rutin
            $wellnessCandidates = $candidates
                ->reject(fn(Service $s) => $this->isTherapeuticComplaintMassage($s) || $this->isCoreRecoveryTherapy($s))
                ->values();

            if ($wellnessCandidates->count() >= $topN) {
                return $wellnessCandidates;
            }

            // Fallback ringan jika kandidat sehat terbatas: minimal kecualikan pijat keluhan
            $withoutComplaintMassage = $candidates
                ->reject(fn(Service $s) => $this->isTherapeuticComplaintMassage($s))
                ->values();

            return $withoutComplaintMassage->count() >= $topN ? $withoutComplaintMassage : $candidates;
        }

        // [ATURAN 4] Pelanggan memiliki riwayat keluhan -> cek kondisi sesi paling terakhir
        $isLatestTherapeuticComplaint = $latestReservation?->service
            ? $this->isTherapeuticComplaintMassage($latestReservation->service)
            : false;

        if ($isLatestTherapeuticComplaint) {
            // 4a. Sesi terakhir masih terapi keluhan -> fokus ke pemulihan inti (Sinar / Uap / Nebulizer)
            $coreRecoveryCandidates = $candidates
                ->filter(fn(Service $s) => $this->isCoreRecoveryTherapy($s))
                ->values();

            if ($coreRecoveryCandidates->count() >= $topN) {
                return $coreRecoveryCandidates;
            }

            // 4b. Jika pemulihan inti kurang dari Top-N, sertakan pemulihan pendukung (Tapping)
            $recoveryCandidates = $candidates
                ->filter(fn(Service $s) => $this->isRecoverySupportTherapy($s))
                ->values();

            if ($recoveryCandidates->count() >= $topN) {
                return $recoveryCandidates;
            }
        }

        // 4c. Sesi terakhir sudah spa rutin (sembuh) -> kecualikan pijat keluhan & tindakan non-terapi
        $safeCandidates = $candidates
            ->reject(fn(Service $s) => $this->isTherapeuticComplaintMassage($s) || $this->isNonTherapyProcedure($s))
            ->values();

        return $safeCandidates->count() >= $topN ? $safeCandidates : $candidates;
    }

    /**
     * [ATURAN 2] Penyaringan Fase Maternal (Kategori: mom_treatment).
     *
     * - Fase Pascamelahirkan / Menyusui (TAG_MOM_POSTPARTUM: Laktasi, Nifas):
     *   Utamakan perawatan pelengkap non-pijat tubuh (Hidroterapi, Bekam, Totok Wajah),
     *   atau minimal kecualikan Pijat Hamil (TAG_MOM_PRENATAL).
     * - Fase Hamil (TAG_MOM_PRENATAL: Hamil):
     *   Kecualikan Pijat Nifas agar sesuai kondisi kehamilan.
     */
    private function applyMaternalClinicalFilter(Collection $candidates, ?Service $latestService, Collection $history, int $topN): Collection
    {
        $hasMomHistory = $history->contains(
            fn(Reservation $res) => $res->service && $res->service->category === 'mom_treatment'
        );

        if (! $hasMomHistory || ! $latestService || $latestService->category !== 'mom_treatment') {
            return $candidates;
        }

        $isPostpartumOrLactation = $this->serviceHasAnyTag($latestService, self::TAG_MOM_POSTPARTUM);
        $isPrenatal              = $this->serviceHasAnyTag($latestService, self::TAG_MOM_PRENATAL);

        $momCandidates = $candidates->filter(fn(Service $s) => $s->category === 'mom_treatment');

        if ($isPostpartumOrLactation) {
            // Prioritas 1: Perawatan pelengkap selain pijat tubuh berulang (Hidroterapi, Bekam, Totok Wajah)
            $complementaryMom = $momCandidates->reject(
                fn(Service $s) => $this->serviceHasAnyTag($s, self::TAG_MOM_BODY_MASSAGE)
            );

            if ($complementaryMom->count() >= $topN) {
                return $candidates->reject(
                    fn(Service $s) => $s->category === 'mom_treatment'
                        && $this->serviceHasAnyTag($s, self::TAG_MOM_BODY_MASSAGE)
                )->values();
            }

            // Prioritas 2 (Fallback minimal): Kecualikan Pijat Hamil pada ibu pascamelahirkan
            $withoutPrenatal = $momCandidates->reject(
                fn(Service $s) => $this->serviceHasAnyTag($s, self::TAG_MOM_PRENATAL)
            );
            if ($withoutPrenatal->count() >= $topN) {
                return $candidates->reject(
                    fn(Service $s) => $s->category === 'mom_treatment'
                        && $this->serviceHasAnyTag($s, self::TAG_MOM_PRENATAL)
                )->values();
            }
        } elseif ($isPrenatal) {
            // Kecualikan Pijat Nifas jika sesi terakhir ibu adalah Pijat Hamil
            $withoutPostpartum = $momCandidates->reject(
                fn(Service $s) => $this->serviceHasAnyTag($s, ['nifas'])
            );
            if ($withoutPostpartum->count() >= $topN) {
                return $candidates->reject(
                    fn(Service $s) => $s->category === 'mom_treatment'
                        && $this->serviceHasAnyTag($s, ['nifas'])
                )->values();
            }
        }

        return $candidates;
    }

    // =========================================================================
    // [HELPER PENANDA / TAGGER LAYANAN KLINIS]
    // =========================================================================

    /** Cek apakah nama layanan mengandung salah satu tag kata kunci (case-insensitive). */
    private function serviceHasAnyTag(Service $service, array $tags): bool
    {
        $name = mb_strtolower($service->name);

        foreach ($tags as $tag) {
            if (str_contains($name, $tag)) {
                return true;
            }
        }

        return false;
    }

    /** [Tag: Elektif Khusus] Contoh: Tindik (prosedur satu kali, bukan spa rutin). */
    private function isElectiveOneTimeProcedure(Service $service): bool
    {
        return $this->serviceHasAnyTag($service, self::TAG_ELECTIVE_PROCEDURE);
    }

    /** [Tag: Terapi Keluhan Anak] Kategori `baby_kids_treatment` + kata kunci pijat (Batuk Pilek, Sembelit, dll.). */
    private function isTherapeuticComplaintMassage(Service $service): bool
    {
        return $service->category === 'baby_kids_treatment'
            && $this->serviceHasAnyTag($service, self::TAG_COMPLAINT_MASSAGE);
    }

    /** [Tag: Pemulihan Inti] Kategori `baby_kids_treatment` -> Uap / Nebulizer, Sinar / Infrared, Nebulizer + Infrared. */
    private function isCoreRecoveryTherapy(Service $service): bool
    {
        return $service->category === 'baby_kids_treatment'
            && $this->serviceHasAnyTag($service, self::TAG_CORE_RECOVERY);
    }

    /** [Tag: Pemulihan Pendukung] Gabungan Pemulihan Inti + Tapping (fallback jika pemulihan inti < Top-N). */
    private function isRecoverySupportTherapy(Service $service): bool
    {
        if ($this->isCoreRecoveryTherapy($service)) {
            return true;
        }

        return $service->category === 'baby_kids_treatment'
            && $this->serviceHasAnyTag($service, self::TAG_SUPPORT_RECOVERY);
    }

    /** [Tag: Non-Terapi Anak] Kategori `baby_kids_treatment` -> Tindik & Potong Kuku. */
    private function isNonTherapyProcedure(Service $service): bool
    {
        return $service->category === 'baby_kids_treatment'
            && $this->serviceHasAnyTag($service, self::TAG_NON_THERAPY);
    }

    /**
     * Fallback cold start: layanan terpopuler (best seller) berdasarkan usia bayi.
     *
     * Alur:
     * 1. Hitung usia (bulan) setiap bayi dari birth_date di profil anak.
     * 2. Saring layanan aktif yang rentang usianya (age_min_months–age_max_months)
     *    mencakup usia salah satu bayi tersebut.
     * 3. Urutkan berdasarkan jumlah reservasi berstatus completed (descending).
     * 4. Jika profil anak belum diisi (atau tidak ada layanan yang cocok),
     *    kembalikan layanan terpopuler secara umum.
     *
     * @return Collection<int, Service>
     */
    private function fallbackPopularServices(User $user, int $topN): Collection
    {
        // Usia bayi dalam bulan, dihitung dari tanggal lahir
        $babyAges = $this->getUserBabyAges($user);

        $results = collect();

        if ($babyAges->isNotEmpty()) {
            $results = $this->popularServicesQuery()
                ->where(function ($query) use ($babyAges) {
                    foreach ($babyAges as $age) {
                        // Layanan cocok jika age_min <= usia <= age_max
                        // (age_min null = 0, age_max null = tanpa batas atas)
                        $query->orWhere(function ($q) use ($age) {
                            $q->where(fn($q2) => $q2->whereNull('age_min_months')->orWhere('age_min_months', '<=', $age))
                              ->where(fn($q2) => $q2->whereNull('age_max_months')->orWhere('age_max_months', '>=', $age));
                        });
                    }
                })
                ->take($topN)
                ->get();

            if ($results->isNotEmpty()) {
                $this->coldStartType = self::COLD_START_AGE_BASED;
            }
        }

        // Profil anak belum diisi / tidak ada layanan yang cocok → best seller umum
        if ($results->isEmpty()) {
            $results = $this->popularServicesQuery()->take($topN)->get();
            $this->coldStartType = self::COLD_START_GENERAL;
        }

        return $results->map(function (Service $service) {
            // Tandai sebagai cold-start (tidak ada similarity score)
            $service->similarity_score = null;
            return $service;
        });
    }

    /**
     * Ambil daftar usia anak (dalam bulan) milik pengguna berdasarkan tanggal lahir.
     *
     * @return Collection<int, int>
     */
    private function getUserBabyAges(User $user): Collection
    {
        return $user->babies()
            ->whereNotNull('birth_date')
            ->get()
            ->map(fn($baby) => (int) $baby->birth_date->diffInMonths(now()))
            ->unique()
            ->values();
    }

    /**
     * Query dasar layanan aktif diurutkan berdasarkan jumlah reservasi completed.
     */
    private function popularServicesQuery()
    {
        return Service::active()
            ->withCount([
                'reservations as completed_count' => fn($q) => $q->where('status', Reservation::STATUS_COMPLETED),
            ])
            ->orderByDesc('completed_count')
            ->orderBy('id');
    }
}
