<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Formats de gélatine proposés à l'ajout : rouleau, feuille et formats découpés pour les
     * projecteurs du parc (PC, découpes, PAR, cycliode).
     */
    public function up(): void
    {
        Schema::create('gel_formats', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('label', 80);
            $table->string('kind', 20);
            $table->string('size', 80)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        $now = now();
        $formats = [
            ['code' => 'roll', 'label' => 'Rouleau', 'kind' => 'roll', 'sort_order' => 10],
            ['code' => 'sheet', 'label' => 'Feuille', 'kind' => 'sheet', 'sort_order' => 20],
            ['code' => 'pc_1kw', 'label' => 'PC 1kW', 'kind' => 'projector', 'sort_order' => 30],
            ['code' => 'pc_2kw', 'label' => 'PC 2kW', 'kind' => 'projector', 'sort_order' => 40],
            ['code' => 'decoupe_1kw_adb', 'label' => 'Découpe 1kW ADB', 'kind' => 'projector', 'sort_order' => 50],
            ['code' => 'decoupe_1kw_rjuliat', 'label' => 'Découpe 1kW R.Juliat', 'kind' => 'projector', 'sort_order' => 60],
            ['code' => 'decoupe_2kw_adb', 'label' => 'Découpe 2kW ADB', 'kind' => 'projector', 'sort_order' => 70],
            ['code' => 'decoupe_2kw_rjuliat', 'label' => 'Découpe 2kW R.Juliat', 'kind' => 'projector', 'sort_order' => 80],
            ['code' => 'par', 'label' => 'PAR', 'kind' => 'projector', 'sort_order' => 90],
            ['code' => 'cycliode', 'label' => 'Cycliode', 'kind' => 'projector', 'sort_order' => 100],
        ];

        DB::table('gel_formats')->insert(array_map(fn (array $format): array => [
            ...$format,
            'active' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ], $formats));
    }

    public function down(): void
    {
        Schema::dropIfExists('gel_formats');
    }
};
