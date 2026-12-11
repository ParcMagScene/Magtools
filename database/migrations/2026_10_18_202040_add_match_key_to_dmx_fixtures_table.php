<?php

use App\Models\DmxFixture;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Clé de rapprochement marque + modèle (« Robe Lighting MegaPointe » = « Robe Megapointe »),
     * utilisée pour fusionner les machines venant de plusieurs bibliothèques.
     */
    public function up(): void
    {
        Schema::table('dmx_fixtures', function (Blueprint $table) {
            $table->string('match_key')->nullable()->after('model')->index();
        });

        DB::table('dmx_fixtures')->orderBy('id')->each(function (object $fixture): void {
            DB::table('dmx_fixtures')->where('id', $fixture->id)->update([
                'match_key' => DmxFixture::matchKey($fixture->manufacturer, $fixture->model),
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('dmx_fixtures', function (Blueprint $table) {
            $table->dropColumn('match_key');
        });
    }
};
