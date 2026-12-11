<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Consommation électrique d'une machine (W), utilisée par le plan bloc. Une conso saisie
     * sur la page Bloc pour une machine qui n'en a pas arrive en « conso proposée » à valider.
     */
    public function up(): void
    {
        Schema::table('dmx_fixtures', function (Blueprint $table) {
            $table->unsignedSmallInteger('power_w')->nullable()->after('model');
            $table->unsignedSmallInteger('suggested_power_w')->nullable()->after('power_w');
        });
    }

    public function down(): void
    {
        Schema::table('dmx_fixtures', function (Blueprint $table) {
            $table->dropColumn(['power_w', 'suggested_power_w']);
        });
    }
};
