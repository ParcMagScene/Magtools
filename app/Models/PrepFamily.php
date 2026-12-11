<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Position d'une famille de la base matériel (ordre choisi dans l'admin).
 */
class PrepFamily extends Model
{
    protected $fillable = ['name', 'position'];

    protected function casts(): array
    {
        return [
            'position' => 'integer',
        ];
    }

    /**
     * Toutes les familles utilisées par la base, dans l'ordre choisi : d'abord celles qui ont
     * une position, puis les autres par ordre alphabétique.
     *
     * @return Collection<int, string>
     */
    public static function orderedNames(): Collection
    {
        $positions = self::pluck('position', 'name');
        $families = PrepItem::whereNotNull('family')->distinct()->pluck('family');

        return $families
            ->sort(function (string $a, string $b) use ($positions): int {
                $positionA = $positions[$a] ?? PHP_INT_MAX;
                $positionB = $positions[$b] ?? PHP_INT_MAX;

                // Sans accents pour classer « Éclairage » avec les E, comme dans le navigateur.
                return $positionA <=> $positionB ?: strcasecmp(Str::ascii($a), Str::ascii($b));
            })
            ->values();
    }

    /**
     * Monte (-1) ou descend (+1) une famille d'un cran et enregistre l'ordre complet.
     */
    public static function move(string $name, int $direction): void
    {
        $names = self::orderedNames()->all();
        $index = array_search($name, $names, true);
        $target = $index === false ? false : $index + $direction;

        if ($target === false || $target < 0 || $target >= count($names)) {
            return;
        }

        [$names[$index], $names[$target]] = [$names[$target], $names[$index]];

        foreach ($names as $position => $family) {
            self::updateOrCreate(['name' => $family], ['position' => $position + 1]);
        }
    }
}
