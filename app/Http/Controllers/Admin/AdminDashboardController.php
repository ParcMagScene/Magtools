<?php

namespace App\Http\Controllers\Admin;

use App\Enums\DmxFixtureStatus;
use App\Http\Controllers\Controller;
use App\Models\DmxFixture;
use App\Models\Fixture;
use App\Models\FixtureCategory;
use App\Models\GelFormat;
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
            'prepItemsCount' => PrepItem::count(),
            'prepUnclassifiedCount' => PrepItem::unclassified()->count(),
            'gelFormatsCount' => GelFormat::count(),
        ]);
    }
}
