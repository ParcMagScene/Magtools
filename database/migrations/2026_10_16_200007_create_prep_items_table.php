<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catalogue du matériel MagScene proposé dans les listes de préparation.
     * Les câbles ont une ligne par longueur (length_m), le reste n'en a pas.
     */
    public function up(): void
    {
        Schema::create('prep_items', function (Blueprint $table) {
            $table->id();
            $table->string('department');
            $table->string('section');
            $table->string('name');
            $table->decimal('length_m', 5, 1)->nullable();
            $table->string('code')->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();

            $table->unique(['department', 'section', 'name', 'length_m']);
            $table->index(['department', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prep_items');
    }
};
