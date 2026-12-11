<?php

namespace App\Console\Commands;

use App\Models\PrepItem;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Range automatiquement les références de câble dans le tableau des câbles de « Mes listes »
 * (onglet, section, ligne, longueur). Rejouable : les rangements vérifiés par l'admin ne sont
 * jamais modifiés, seules les références pas encore rangées sont traitées.
 */
#[Signature('prep:classify-cables')]
#[Description('Range les câbles de la base matériel dans le tableau des câbles des listes')]
class ClassifyPrepCables extends Command
{
    public function handle(): int
    {
        $count = self::classifyNew();

        $this->info("{$count} référence(s) de câble rangée(s) automatiquement.");

        return self::SUCCESS;
    }

    /**
     * Range les câbles pas encore rangés ; renvoie le nombre de références traitées.
     */
    public static function classifyNew(): int
    {
        $items = PrepItem::cableCandidates()->whereNull('cable_category')->where('cable_checked', false)->get();

        DB::transaction(function () use ($items): void {
            $items->each(function (PrepItem $item): void {
                $guess = $item->guessCableClassification();
                if ($guess['cable_category'] !== null) {
                    $item->update($guess);
                }
            });
        });

        return $items->filter(fn (PrepItem $item): bool => $item->cable_category !== null)->count();
    }
}
