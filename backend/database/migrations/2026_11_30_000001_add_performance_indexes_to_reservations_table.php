<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->index(['reservation_date', 'status'], 'reservations_date_status_index');
            $table->index(['status', 'expires_at'], 'reservations_status_expires_index');
        });
    }

    public function down(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->dropIndex('reservations_date_status_index');
            $table->dropIndex('reservations_status_expires_index');
        });
    }
};
