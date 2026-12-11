<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Code à 4 chiffres choisi à la création d'une liste (haché). Une liste sans code
     * (créée avant) reste ouverte à tous.
     */
    public function up(): void
    {
        Schema::table('prep_lists', function (Blueprint $table) {
            $table->string('access_code')->nullable()->after('revision');
        });
    }

    public function down(): void
    {
        Schema::table('prep_lists', function (Blueprint $table) {
            $table->dropColumn('access_code');
        });
    }
};
