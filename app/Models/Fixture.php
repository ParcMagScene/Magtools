<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Fixture extends Model
{
    use HasFactory;

    protected $fillable = ['fixture_category_id', 'name', 'description', 'image'];

    /**
     * @return BelongsTo<FixtureCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(FixtureCategory::class, 'fixture_category_id');
    }

    /**
     * @return HasMany<FixtureFile, $this>
     */
    public function files(): HasMany
    {
        return $this->hasMany(FixtureFile::class);
    }

    public function imageUrl(): ?string
    {
        return $this->image ? Storage::disk('public')->url($this->image) : null;
    }

    protected static function booted(): void
    {
        static::deleting(function (Fixture $fixture): void {
            if ($fixture->image) {
                Storage::disk('public')->delete($fixture->image);
            }

            // Suppression explicite (et non via cascade SQL) pour déclencher le nettoyage disque de chaque fichier.
            $fixture->files->each->delete();
        });
    }
}
