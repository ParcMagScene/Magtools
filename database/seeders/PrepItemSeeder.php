<?php

namespace Database\Seeders;

use App\Models\PrepItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Base matériel des listes, reprise de MagPrep (equipements-merged.csv : Référence, Nom,
 * Famille, Catégorie, Type). Rejouable : seules les références absentes sont ajoutées, les
 * corrections faites dans l'admin ne sont jamais écrasées.
 */
class PrepItemSeeder extends Seeder
{
    public const CSV_PATH = __DIR__.'/magprep-equipements.csv';

    public function run(): void
    {
        $handle = fopen(self::CSV_PATH, 'r');
        if ($handle === false) {
            throw new RuntimeException('Fichier introuvable : '.self::CSV_PATH);
        }

        $headers = array_map(fn (string $header): string => trim($header, "\u{FEFF} \t"), fgetcsv($handle, escape: ''));
        $existing = PrepItem::pluck('reference')->map(fn (string $reference): string => mb_strtolower($reference))->flip();

        DB::transaction(function () use ($handle, $headers, $existing): void {
            while (($row = fgetcsv($handle, escape: '')) !== false) {
                if (count($row) !== count($headers)) {
                    continue;
                }

                $record = array_combine($headers, array_map('trim', $row));
                $reference = $record['Référence'];

                if ($reference === '' || $existing->has(mb_strtolower($reference))) {
                    continue;
                }

                PrepItem::create([
                    'reference' => $reference,
                    'name' => $record['Nom'] !== '' ? $record['Nom'] : $reference,
                    'family' => $record['Famille'] ?: null,
                    'category' => $record['Catégorie'] ?: null,
                    'kind' => $record['Type'] ?: null,
                ]);

                $existing->put(mb_strtolower($reference), true);
            }
        });

        fclose($handle);
    }
}
