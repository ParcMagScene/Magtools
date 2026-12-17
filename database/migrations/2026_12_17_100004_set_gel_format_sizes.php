<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Dimensions réelles des porte-gélatines (fournisseurs : ADB, Robert Juliat, PAR 64,
     * face de l'ADB ALC4 pour le cycliode LED qui n'a pas de porte-gélatine).
     */
    public function up(): void
    {
        $sizes = [
            'pc_1kw' => '185 x 185 mm',                 // ADB C101 / C103 (porte-filtre PFM/185)
            'pc_2kw' => '245 x 245 mm',                 // ADB C201 / C203 (PFM/245), Robert Juliat 329HPC
            'decoupe_1kw_adb' => '185 x 185 mm',        // ADB Europe 105 (PFM/185)
            'decoupe_1kw_rjuliat' => '180 x 180 mm',    // Robert Juliat 611SX / 613SX / 614SX (standard)
            'decoupe_2kw_adb' => '245 x 245 mm',        // ADB Europe 205 (PFM/245)
            'decoupe_2kw_rjuliat' => '215 x 215 mm',    // Robert Juliat 710SX2 / 711SX2 / 713SX2 / 714SX2 (PF1000M2)
            'par' => '254 x 254 mm',                    // PAR 64 (10 x 10 pouces)
            'cycliode' => '496 x 268 mm',               // face avant de l'ADB ALC4
        ];

        foreach ($sizes as $code => $size) {
            DB::table('gel_formats')->where('code', $code)->update(['size' => $size, 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        DB::table('gel_formats')->whereIn('code', ['pc_1kw', 'pc_2kw', 'decoupe_1kw_adb', 'decoupe_1kw_rjuliat', 'decoupe_2kw_adb', 'decoupe_2kw_rjuliat', 'par', 'cycliode'])->update(['size' => null]);
    }
};
