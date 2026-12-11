<?php

namespace Tests\Feature;

use App\Models\DmxFixture;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BlocTest extends TestCase
{
    use RefreshDatabase;

    public function test_bloc_page_is_public_and_listed_in_the_light_menu(): void
    {
        $this->get(route('outils.lumiere.bloc'))
            ->assertOk()
            ->assertSee('Plan bloc')
            ->assertSee(route('outils.lumiere.bloc'));
    }

    public function test_library_fixtures_are_returned_with_their_power(): void
    {
        $painte = DmxFixture::factory()->withModes([['name' => 'Mode 1 - Standard 16 bit', 'channels' => 44]])
            ->create(['manufacturer' => 'Robe', 'model' => 'Painte', 'power_w' => 370]);
        $pending = DmxFixture::factory()->pending()->withModes()->create();

        $this->getJson(route('outils.lumiere.bloc.machines', ['ids' => [$painte->id, $pending->id]]))
            ->assertOk()
            ->assertJsonCount(1, 'fixtures')
            ->assertJsonPath('fixtures.0.power', 370)
            ->assertJsonPath('fixtures.0.modes.0.channels', 44);
    }

    public function test_a_power_typed_on_the_page_is_only_suggested_when_the_library_has_none(): void
    {
        $withoutPower = DmxFixture::factory()->withModes()->create();
        $withPower = DmxFixture::factory()->withModes()->create(['power_w' => 180]);

        $this->postJson(route('outils.lumiere.bloc.suggest-power', $withoutPower), ['power_w' => 750])->assertAccepted();
        $this->postJson(route('outils.lumiere.bloc.suggest-power', $withPower), ['power_w' => 999])->assertAccepted();

        $this->assertSame(750, $withoutPower->fresh()->suggested_power_w);
        $this->assertNull($withoutPower->fresh()->power_w);
        $this->assertNull($withPower->fresh()->suggested_power_w);
        $this->assertSame(180, $withPower->fresh()->power_w);
    }

    public function test_a_suggested_power_must_be_realistic(): void
    {
        $fixture = DmxFixture::factory()->withModes()->create();

        $this->postJson(route('outils.lumiere.bloc.suggest-power', $fixture), ['power_w' => 0])
            ->assertJsonValidationErrors('power_w');
    }

    public function test_admin_can_approve_or_reject_a_suggested_power(): void
    {
        session(['admin_authenticated' => true]);
        $approved = DmxFixture::factory()->withModes()->create(['suggested_power_w' => 750]);
        $rejected = DmxFixture::factory()->withModes()->create(['suggested_power_w' => 9000]);

        $this->get(route('admin.dmx-fixtures.index'))->assertOk()->assertSee('Consos proposées');

        $this->patch(route('admin.dmx-fixtures.approve-power', $approved))->assertRedirect();
        $this->delete(route('admin.dmx-fixtures.reject-power', $rejected))->assertRedirect();

        $this->assertSame(750, $approved->fresh()->power_w);
        $this->assertNull($approved->fresh()->suggested_power_w);
        $this->assertNull($rejected->fresh()->power_w);
        $this->assertNull($rejected->fresh()->suggested_power_w);
    }

    public function test_admin_can_set_the_power_of_a_fixture(): void
    {
        session(['admin_authenticated' => true]);
        $fixture = DmxFixture::factory()->withModes()->create(['manufacturer' => 'Cameo', 'model' => 'Zenit Z120 G2', 'suggested_power_w' => 200]);

        $this->put(route('admin.dmx-fixtures.update', $fixture), [
            'manufacturer' => 'Cameo',
            'model' => 'Zenit Z120 G2',
            'power_w' => 180,
            'modes' => [['name' => '10 ch', 'channels' => 10]],
        ])->assertRedirect(route('admin.dmx-fixtures.index'));

        $this->assertSame(180, $fixture->fresh()->power_w);
        $this->assertNull($fixture->fresh()->suggested_power_w);
    }

    public function test_a_proposed_fixture_keeps_its_power(): void
    {
        $this->postJson(route('outils.lumiere.dmx-patch.propose'), [
            'manufacturer' => 'Martin',
            'model' => 'Raven XIP',
            'power_w' => 450,
            'modes' => [['name' => 'Standard', 'channels' => 24]],
        ])->assertCreated();

        $this->assertSame(450, DmxFixture::firstWhere('model', 'Raven XIP')->power_w);
    }
}
