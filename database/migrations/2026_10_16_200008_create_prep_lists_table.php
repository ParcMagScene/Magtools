<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Listes de préparation partagées : n'importe qui peut les ouvrir et les modifier.
     */
    public function up(): void
    {
        Schema::create('prep_lists', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('dates')->nullable();
            $table->string('venue')->nullable();
            $table->string('stage_contact')->nullable();
            $table->string('control_contact')->nullable();
            $table->string('prepared_by')->nullable();
            $table->text('comment')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prep_lists');
    }
};
