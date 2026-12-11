<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Bibliothèque de machines pour le patch DMX : importée d'Open Fixture Library,
     * complétée à la main par l'admin et par les propositions des utilisateurs.
     */
    public function up(): void
    {
        Schema::create('dmx_fixtures', function (Blueprint $table) {
            $table->id();
            $table->string('manufacturer');
            $table->string('model');
            $table->string('source'); // ofl | admin | proposal
            $table->string('source_key')->nullable()->unique(); // "fabricant/machine" pour Open Fixture Library
            $table->string('status'); // approved | pending
            $table->boolean('edited_by_admin')->default(false); // protège des mises à jour de l'import
            $table->timestamps();

            $table->index(['status', 'manufacturer', 'model']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dmx_fixtures');
    }
};
