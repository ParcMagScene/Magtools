<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DmxFixtureMode extends Model
{
    protected $fillable = ['dmx_fixture_id', 'name', 'channels', 'position'];

    protected function casts(): array
    {
        return [
            'channels' => 'integer',
            'position' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<DmxFixture, $this>
     */
    public function fixture(): BelongsTo
    {
        return $this->belongsTo(DmxFixture::class, 'dmx_fixture_id');
    }
}
