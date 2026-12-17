<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Gélatines ajoutées à une liste : référence du nuancier, format, quantité et commentaire.
     * Le fabricant, le code, le nom, la couleur et le format sont copiés à l'ajout : la ligne
     * reste lisible dans le PDF même si le nuancier ou le format est modifié ensuite.
     */
    public function up(): void
    {
        Schema::create('prep_list_gels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prep_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('gel_filter_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('gel_format_id')->nullable()->constrained()->nullOnDelete();
            $table->string('manufacturer', 40)->nullable();
            $table->string('range', 60)->nullable();
            $table->string('code', 20)->nullable();
            $table->string('name', 160);
            $table->string('hex', 7)->nullable();
            $table->string('format_label', 80)->nullable();
            $table->string('format_note', 120)->nullable();
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->string('comment', 120)->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();

            $table->index('prep_list_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prep_list_gels');
    }
};
