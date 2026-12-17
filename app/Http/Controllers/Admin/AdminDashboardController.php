<?php

namespace App\Http\Controllers\Admin;

use App\Enums\DmxFixtureStatus;
use App\Enums\PrepCableCategory;
use App\Http\Controllers\Controller;
use App\Models\DmxFixture;
use App\Models\Fixture;
use App\Models\FixtureCategory;
use App\Models\GelFormat;
use App\Models\PrepConsoType;
use App\Models\PrepItem;
use App\Models\RackDevice;
use Illuminate\View\View;

class AdminDashboardController extends Controller
{
    public function index(): View
    {
        return view('admin.dashboard', [
            'categoriesCount' => FixtureCategory::count(),
            'fixturesCount' => Fixture::count(),
            'rackDevicesCount' => RackDevice::count(),
            'dmxFixturesCount' => DmxFixture::approved()->count(),
            'dmxPendingCount' => DmxFixture::where('status', DmxFixtureStatus::Pending)->count() + DmxFixture::approved()->whereNotNull('suggested_power_w')->count(),
            'prepItemsCount' => PrepItem::withoutConso()->count(),
            'prepUnclassifiedCount' => PrepItem::withoutConso()->unclassified()->count(),
            'gelFormatsCount' => GelFormat::count(),
            'consoTypesCount' => PrepConsoType::count(),
            'consoReferencesCount' => PrepItem::where('cable_category', PrepCableCategory::Consumables->value)->count(),
        ]);
    }
}
