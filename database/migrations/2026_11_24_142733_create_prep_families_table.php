<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Ordre des familles de la base matériel (arborescence « Matériel », bulletin, export),
     * choisi dans l'admin. Une famille absente d'ici passe après, par ordre alphabétique.
     */
    public function up(): void
    {
        Schema::create('prep_families', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prep_families');
    }
};
