<?php

namespace App\Console\Commands;

use App\Models\GelFilter;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Importe les nuanciers LEE et Rosco (fichiers JSON du dossier storage/app/private) dans
 * `gel_filters`. Rejouable : chaque référence est mise à jour sans doublon, et son état
 * actif/inactif réglé dans l'admin est conservé.
 */
#[Signature('gels:import')]
#[Description('Importe les nuanciers de gélatines LEE et Rosco dans la base')]
class ImportGels extends Command
{
    public function handle(): int
    {
        $files = [
            storage_path('app/private/lee-filters.json'),
            storage_path('app/private/rosco-filters.json'),
        ];

        $total = 0;
        foreach ($files as $file) {
            if (! is_file($file)) {
                $this->warn('Fichier absent : '.basename($file));
                continue;
            }

            $entries = json_decode((string) file_get_contents($file), true);
            if (! is_array($entries)) {
                $this->error('Fichier illisible : '.basename($file));
                continue;
            }

            DB::transaction(function () use ($entries): void {
                foreach ($entries as $entry) {
                    $manufacturer = $entry['manufacturer'] ?? 'LEE';
                    $hex = strtoupper((string) ($entry['hex'] ?? '#FFFFFF'));

                    GelFilter::updateOrCreate(
                        ['manufacturer' => $manufacturer, 'code' => (string) $entry['code']],
                        [
                            'range' => $entry['brand'] ?? 'LEE',
                            'name' => (string) $entry['name'],
                            'hex' => $hex,
                            'hue' => self::hueFromHex($hex),
                            'chroma' => isset($entry['chroma']) ? (int) $entry['chroma'] : null,
                            'transmission' => isset($entry['transmission']) ? (int) $entry['transmission'] : null,
                            'description' => $entry['description'] ?? null,
                            'source_formats' => $entry['formats'] ?? null,
                        ],
                    );
                }
            });

            $total += count($entries);
            $this->info(basename($file).' : '.count($entries).' référence(s).');
        }

        $this->info("{$total} référence(s) de gélatine importée(s) au total.");

        return self::SUCCESS;
    }

    /**
     * Teinte (0-360°) d'une couleur #RRGGBB, pour la roue de couleur de l'éditeur.
     */
    public static function hueFromHex(string $hex): ?int
    {
        $hex = ltrim($hex, '#');
        if (strlen($hex) !== 6) {
            return null;
        }

        $r = hexdec(substr($hex, 0, 2)) / 255;
        $g = hexdec(substr($hex, 2, 2)) / 255;
        $b = hexdec(substr($hex, 4, 2)) / 255;
        $max = max($r, $g, $b);
        $min = min($r, $g, $b);
        $delta = $max - $min;

        if ($delta == 0.0) {
            return 0;
        }

        if ($max === $r) {
            $hue = fmod(($g - $b) / $delta, 6);
        } elseif ($max === $g) {
            $hue = ($b - $r) / $delta + 2;
        } else {
            $hue = ($r - $g) / $delta + 4;
        }

        $hue *= 60;
        if ($hue < 0) {
            $hue += 360;
        }

        return (int) round($hue);
    }
}
