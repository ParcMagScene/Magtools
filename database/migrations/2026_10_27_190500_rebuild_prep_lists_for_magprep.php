<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * « Mes listes » passe au fonctionnement de MagPrep : une base de références (code article,
     * désignation, famille › catégorie › type) dans laquelle on pioche ligne par ligne.
     * Les listes de l'ancien catalogue câblage provisoire ne correspondent à aucune référence :
     * elles sont supprimées.
     */
    public function up(): void
    {
        Schema::dropIfExists('prep_list_lines');
        Schema::dropIfExists('prep_items');
        DB::table('prep_lists')->delete();

        Schema::create('prep_folders', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80)->unique();
            $table->timestamps();
        });

        Schema::table('prep_lists', function (Blueprint $table) {
            $table->dropColumn(['stage_contact', 'control_contact']);
        });

        Schema::table('prep_lists', function (Blueprint $table) {
            $table->foreignId('prep_folder_id')->nullable()->after('id')->constrained()->nullOnDelete();
            $table->unsignedInteger('revision')->default(0)->after('comment');
        });

        Schema::create('prep_items', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 60)->unique();
            $table->string('name');
            $table->string('family', 120)->nullable();
            $table->string('category', 120)->nullable();
            $table->string('kind', 120)->nullable();
            $table->boolean('hidden')->default(false);
            $table->timestamps();

            $table->index(['family', 'category', 'kind']);
        });

        Schema::create('prep_list_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prep_list_id')->constrained()->cascadeOnDelete();
            // Référence de la base, ou null pour une ligne libre (ou une référence supprimée
            // depuis : la ligne garde alors sa copie du code et de la désignation).
            $table->foreignId('prep_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('reference', 60)->nullable();
            $table->string('name');
            $table->string('family', 120)->nullable();
            $table->unsignedTinyInteger('line_type')->default(2);
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->string('comment', 120)->nullable();
            $table->timestamps();

            $table->index('prep_list_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prep_list_lines');
        Schema::dropIfExists('prep_items');

        Schema::table('prep_lists', function (Blueprint $table) {
            $table->dropConstrainedForeignId('prep_folder_id');
            $table->dropColumn('revision');
            $table->string('stage_contact')->nullable();
            $table->string('control_contact')->nullable();
        });

        Schema::dropIfExists('prep_folders');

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
        });

        Schema::create('prep_list_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prep_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('prep_item_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity')->default(0);
            $table->string('comment')->nullable();
            $table->timestamps();
        });
    }
};
