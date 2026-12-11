<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tableau des câbles de « Mes listes » : chaque référence de câble est rangée dans un onglet
     * (Light, Son…), une section, une ligne et une longueur. `cable_checked` indique que l'admin
     * a vérifié ce rangement (il n'est alors plus modifié par le rangement automatique).
     * `unavailable` : référence que MagScene n'a pas en ce moment (affichée avec une alerte).
     */
    public function up(): void
    {
        Schema::table('prep_items', function (Blueprint $table) {
            $table->boolean('unavailable')->default(false)->after('hidden');
            $table->string('cable_category', 20)->nullable()->after('unavailable');
            $table->string('cable_section', 120)->nullable()->after('cable_category');
            $table->string('cable_row', 160)->nullable()->after('cable_section');
            $table->decimal('cable_length_m', 6, 2)->nullable()->after('cable_row');
            $table->boolean('cable_checked')->default(false)->after('cable_length_m');

            $table->index('cable_category');
        });
    }

    public function down(): void
    {
        Schema::table('prep_items', function (Blueprint $table) {
            $table->dropIndex(['cable_category']);
            $table->dropColumn(['unavailable', 'cable_category', 'cable_section', 'cable_row', 'cable_length_m', 'cable_checked']);
        });
    }
};
