<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Quantité demandée par référence. Une ligne absente vaut 0 ; une ligne remise à 0
     * est conservée pour que les autres postes voient le changement.
     */
    public function up(): void
    {
        Schema::create('prep_list_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prep_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('prep_item_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity')->default(0);
            $table->string('comment')->nullable();
            $table->timestamps();

            $table->unique(['prep_list_id', 'prep_item_id']);
            $table->index(['prep_list_id', 'updated_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prep_list_lines');
    }
};
