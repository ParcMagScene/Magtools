<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Nuanciers de gélatines (LEE, Rosco Roscolux, Rosco e-colour+) importés depuis les
     * catalogues officiels : une ligne par référence de couleur.
     */
    public function up(): void
    {
        Schema::create('gel_filters', function (Blueprint $table) {
            $table->id();
            $table->string('manufacturer', 40);
            $table->string('range', 60)->nullable();
            $table->string('code', 20);
            $table->string('name', 160);
            $table->string('hex', 7);
            $table->unsignedSmallInteger('hue')->nullable();
            $table->unsignedInteger('chroma')->nullable();
            $table->unsignedTinyInteger('transmission')->nullable();
            $table->text('description')->nullable();
            $table->json('source_formats')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();

            $table->unique(['manufacturer', 'code']);
            $table->index(['manufacturer', 'range']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gel_filters');
    }
};
