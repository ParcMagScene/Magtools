<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Copie les dimensions du format sur la ligne de gélatine : le PDF et l'interface gardent
     * la taille même si le format est modifié ou supprimé ensuite.
     */
    public function up(): void
    {
        Schema::table('prep_list_gels', function (Blueprint $table) {
            $table->string('format_size', 80)->nullable()->after('format_label');
        });
    }

    public function down(): void
    {
        Schema::table('prep_list_gels', function (Blueprint $table) {
            $table->dropColumn('format_size');
        });
    }
};
