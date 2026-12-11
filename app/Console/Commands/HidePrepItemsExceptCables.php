<?php

namespace App\Console\Commands;

use App\Models\PrepItem;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * « Mes listes » sert d'abord au câblage : masque toutes les références qui ne sont pas dans
 * les tableaux des câbles (lumières, enceintes, ponts…). L'admin réaffiche ensuite ce qu'il
 * veut, référence par référence ou par branche entière. Lancer après prep:classify-cables.
 */
#[Signature('prep:hide-non-cables')]
#[Description('Masque dans les listes toutes les références qui ne sont pas des câbles ou accessoires de câblage')]
class HidePrepItemsExceptCables extends Command
{
    public function handle(): int
    {
        $count = PrepItem::whereNull('cable_category')->where('hidden', false)->update(['hidden' => true]);

        $this->info("{$count} référence(s) masquée(s). Les câbles et accessoires restent proposés.");

        return self::SUCCESS;
    }
}
