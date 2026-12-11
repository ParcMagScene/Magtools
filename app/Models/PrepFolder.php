<?php

namespace App\Models;

use Database\Factories\PrepFolderFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Dossier partagé de « Mes listes » (Festivals, Théâtre…).
 */
class PrepFolder extends Model
{
    /** @use HasFactory<PrepFolderFactory> */
    use HasFactory;

    protected $fillable = ['name'];

    /**
     * @return HasMany<PrepList, $this>
     */
    public function lists(): HasMany
    {
        return $this->hasMany(PrepList::class);
    }
}
