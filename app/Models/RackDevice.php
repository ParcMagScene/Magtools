<?php

namespace App\Models;

use App\Enums\RackDeviceCategory;
use Database\Factories\RackDeviceFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RackDevice extends Model
{
    /** @use HasFactory<RackDeviceFactory> */
    use HasFactory;

    protected $fillable = [
        'category',
        'brand',
        'model',
        'description',
        'rack_units',
        'half_width',
        'channels',
        'depth_mm',
        'weight_kg',
        'power_w',
        'color',
        'available',
    ];

    protected function casts(): array
    {
        return [
            'category' => RackDeviceCategory::class,
            'rack_units' => 'integer',
            'half_width' => 'boolean',
            'channels' => 'integer',
            'depth_mm' => 'integer',
            'weight_kg' => 'float',
            'power_w' => 'integer',
            'available' => 'boolean',
        ];
    }

    /**
     * Données exposées au Rack Builder (JS) : uniquement ce qui sert au rendu et au récapitulatif.
     *
     * @return array{id: int, category: string, brand: string, model: string, description: ?string, rackUnits: int, halfWidth: bool, channels: ?int, depthMm: ?int, weightKg: ?float, powerW: ?int, color: string, available: bool}
     */
    public function toBuilderArray(): array
    {
        return [
            'id' => $this->id,
            'category' => $this->category->value,
            'brand' => $this->brand,
            'model' => $this->model,
            'description' => $this->description,
            'rackUnits' => $this->rack_units,
            'halfWidth' => $this->half_width,
            'channels' => $this->channels,
            'depthMm' => $this->depth_mm,
            'weightKg' => $this->weight_kg,
            'powerW' => $this->power_w,
            'color' => $this->color,
            'available' => $this->available,
        ];
    }
}
