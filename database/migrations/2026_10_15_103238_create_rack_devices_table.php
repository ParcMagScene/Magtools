<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rack_devices', function (Blueprint $table) {
            $table->id();
            $table->string('category');
            $table->string('brand');
            $table->string('model');
            $table->string('description')->nullable();
            $table->unsignedTinyInteger('rack_units');
            $table->boolean('half_width')->default(false);
            $table->unsignedSmallInteger('depth_mm')->nullable();
            $table->decimal('weight_kg', 5, 1)->nullable();
            $table->unsignedSmallInteger('power_w')->nullable();
            $table->string('color', 7);
            $table->timestamps();

            $table->unique(['brand', 'model']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rack_devices');
    }
};
