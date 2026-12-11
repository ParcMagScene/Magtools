<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class FixtureFile extends Model
{
    use HasFactory;

    protected $fillable = ['fixture_id', 'original_name', 'file_path'];

    /**
     * @return BelongsTo<Fixture, $this>
     */
    public function fixture(): BelongsTo
    {
        return $this->belongsTo(Fixture::class);
    }

    protected static function booted(): void
    {
        static::deleting(function (FixtureFile $file): void {
            Storage::disk('public')->delete($file->file_path);
        });
    }
}
