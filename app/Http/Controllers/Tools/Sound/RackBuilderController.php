<?php

namespace App\Http\Controllers\Tools\Sound;

use App\Enums\RackDeviceCategory;
use App\Http\Controllers\Controller;
use App\Models\RackDevice;
use Illuminate\View\View;

class RackBuilderController extends Controller
{
    public function index(): View
    {
        return view('tools.sound.rack-builder.index', [
            'devices' => RackDevice::orderBy('brand')->orderBy('model')->get()
                ->map(fn (RackDevice $device): array => $device->toBuilderArray())
                ->all(),
            'categories' => collect(RackDeviceCategory::cases())
                ->map(fn (RackDeviceCategory $category): array => ['value' => $category->value, 'label' => $category->label()])
                ->all(),
        ]);
    }
}
