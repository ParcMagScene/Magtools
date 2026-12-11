<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dmx_fixture_modes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dmx_fixture_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedSmallInteger('channels');
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dmx_fixture_modes');
    }
};
