<?php

namespace Tests\Feature;

use App\Enums\RackDeviceCategory;
use App\Models\RackDevice;
use Database\Seeders\RackDeviceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RackBuilderTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_use_the_rack_builder_with_the_device_library(): void
    {
        RackDevice::factory()->create(['brand' => 'Shure', 'model' => 'ULXD4Q']);

        $response = $this->get('/outils/son/rack-builder');

        $response->assertOk()->assertSee('ULXD4Q');
    }

    public function test_seeder_can_be_replayed_without_duplicating_devices(): void
    {
        $this->seed(RackDeviceSeeder::class);
        $count = RackDevice::count();

        $this->seed(RackDeviceSeeder::class);

        $this->assertGreaterThan(0, $count);
        $this->assertSame($count, RackDevice::count());
    }

    public function test_seeder_keeps_admin_edits_on_existing_devices(): void
    {
        $this->seed(RackDeviceSeeder::class);
        RackDevice::where('brand', 'Shure')->where('model', 'ULXD4Q')->update(['color' => '#ff0000', 'weight_kg' => 3.2]);

        $this->seed(RackDeviceSeeder::class);

        $this->assertDatabaseHas('rack_devices', ['model' => 'ULXD4Q', 'color' => '#ff0000', 'weight_kg' => 3.2]);
    }

    public function test_seeder_renames_the_legacy_switch_without_changing_its_id(): void
    {
        $legacy = RackDevice::factory()->create([
            'category' => RackDeviceCategory::Network,
            'brand' => 'Générique',
            'model' => 'Switch réseau',
        ]);

        $this->seed(RackDeviceSeeder::class);

        $this->assertSame('Switch 1 Gb/s (Giga)', $legacy->fresh()->model);
        $this->assertSame(1, RackDevice::where('model', 'Switch 1 Gb/s (Giga)')->count());
        $this->assertDatabaseHas('rack_devices', ['model' => 'Switch 100 Mb/s (Mega)']);
    }

    public function test_admin_can_create_a_device(): void
    {
        session(['admin_authenticated' => true]);

        $response = $this->post(route('admin.rack-devices.store'), [
            'category' => RackDeviceCategory::Wireless->value,
            'brand' => 'Shure',
            'model' => 'AD4Q',
            'rack_units' => 1,
            'half_width' => '0',
            'channels' => 4,
            'weight_kg' => '4.5',
            'color' => '#1f2937',
        ]);

        $response->assertRedirect(route('admin.rack-devices.index'));
        $this->assertDatabaseHas('rack_devices', ['brand' => 'Shure', 'model' => 'AD4Q', 'rack_units' => 1, 'channels' => 4]);
    }

    public function test_half_width_is_only_kept_for_one_unit_devices(): void
    {
        session(['admin_authenticated' => true]);

        $this->post(route('admin.rack-devices.store'), [
            'category' => RackDeviceCategory::Stagebox->value,
            'brand' => 'Midas',
            'model' => 'DL16',
            'rack_units' => 3,
            'half_width' => '1',
            'color' => '#111827',
        ]);

        $this->assertDatabaseHas('rack_devices', ['model' => 'DL16', 'half_width' => false]);
    }

    public function test_admin_cannot_create_the_same_brand_and_model_twice(): void
    {
        RackDevice::factory()->create(['brand' => 'Shure', 'model' => 'AD4Q']);
        session(['admin_authenticated' => true]);

        $response = $this->post(route('admin.rack-devices.store'), [
            'category' => RackDeviceCategory::Wireless->value,
            'brand' => 'Shure',
            'model' => 'AD4Q',
            'rack_units' => 1,
            'color' => '#1f2937',
        ]);

        $response->assertSessionHasErrors('model');
        $this->assertSame(1, RackDevice::count());
    }

    public function test_device_management_requires_the_admin_code(): void
    {
        $response = $this->get(route('admin.rack-devices.index'));

        $response->assertRedirect(route('admin.login'));
    }

    public function test_admin_can_toggle_device_availability(): void
    {
        $device = RackDevice::factory()->create(['available' => true]);
        session(['admin_authenticated' => true]);

        $this->patch(route('admin.rack-devices.availability', $device))
            ->assertRedirect(route('admin.rack-devices.index'));
        $this->assertFalse($device->fresh()->available);

        $this->patch(route('admin.rack-devices.availability', $device));
        $this->assertTrue($device->fresh()->available);
    }

    public function test_device_list_switches_and_deletes_without_reloading_the_page(): void
    {
        $device = RackDevice::factory()->create(['available' => true]);
        session(['admin_authenticated' => true]);

        $this->patchJson(route('admin.rack-devices.availability', $device))->assertOk()->assertExactJson(['on' => false]);
        $this->assertFalse($device->fresh()->available);

        $this->get(route('admin.rack-devices.index'))->assertOk()->assertSee('adminSwitch(false, true)', false);

        $this->deleteJson(route('admin.rack-devices.destroy', $device))->assertOk()->assertExactJson(['deleted' => true]);
        $this->assertModelMissing($device);
    }

    public function test_unchecking_available_in_the_form_marks_the_device_unavailable(): void
    {
        $device = RackDevice::factory()->create(['available' => true]);
        session(['admin_authenticated' => true]);

        $this->put(route('admin.rack-devices.update', $device), [
            'category' => $device->category->value,
            'brand' => $device->brand,
            'model' => $device->model,
            'rack_units' => $device->rack_units,
            'available' => '0',
            'color' => $device->color,
        ])->assertRedirect(route('admin.rack-devices.index'));

        $this->assertFalse($device->fresh()->available);
    }

    public function test_availability_toggle_requires_the_admin_code(): void
    {
        $device = RackDevice::factory()->create(['available' => true]);

        $this->patch(route('admin.rack-devices.availability', $device))
            ->assertRedirect(route('admin.login'));

        $this->assertTrue($device->fresh()->available);
    }

    public function test_unavailable_devices_stay_in_the_public_library(): void
    {
        RackDevice::factory()->create(['brand' => 'Shure', 'model' => 'AD4Q', 'available' => false]);

        $this->get(route('outils.son.rack-builder'))
            ->assertOk()
            ->assertSee('AD4Q')
            ->assertSee('"available":false', false);
    }
}
