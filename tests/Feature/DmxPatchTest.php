<?php

namespace Tests\Feature;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use App\Models\DmxFixture;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DmxPatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_patch_page_is_public(): void
    {
        $response = $this->get(route('outils.lumiere.dmx-patch'));

        $response->assertOk();
        $response->assertSee('Machine introuvable');
    }

    public function test_search_only_returns_approved_fixtures_matching_every_word(): void
    {
        DmxFixture::factory()->withModes([['name' => 'Standard', 'channels' => 14], ['name' => 'Extended', 'channels' => 25]])
            ->create(['manufacturer' => 'Martin', 'model' => 'MAC Aura']);
        DmxFixture::factory()->withModes()->create(['manufacturer' => 'Martin', 'model' => 'MAC Viper']);
        DmxFixture::factory()->pending()->withModes()->create(['manufacturer' => 'Martin', 'model' => 'MAC Aura XB']);

        $response = $this->getJson(route('outils.lumiere.dmx-patch.search', ['q' => 'martin aura']));

        $response->assertOk();
        $response->assertJsonCount(1, 'fixtures');
        $response->assertJsonPath('fixtures.0.model', 'MAC Aura');
        $response->assertJsonPath('fixtures.0.modes.1', ['name' => 'Extended', 'channels' => 25]);
    }

    public function test_anyone_can_propose_a_fixture_which_waits_for_validation(): void
    {
        $response = $this->postJson(route('outils.lumiere.dmx-patch.propose'), [
            'manufacturer' => 'Robe',
            'model' => 'MegaPointe',
            'modes' => [['name' => 'Mode 1', 'channels' => 34], ['name' => 'Mode 2', 'channels' => 39]],
        ]);

        $response->assertCreated();
        $fixture = DmxFixture::firstWhere('model', 'MegaPointe');
        $this->assertSame(DmxFixtureStatus::Pending, $fixture->status);
        $this->assertSame(DmxFixtureSource::Proposal, $fixture->source);
        $this->assertSame([34, 39], $fixture->modes->pluck('channels')->all());

        $this->getJson(route('outils.lumiere.dmx-patch.search', ['q' => 'MegaPointe']))->assertJsonCount(0, 'fixtures');
    }

    public function test_a_proposal_needs_valid_modes(): void
    {
        $response = $this->postJson(route('outils.lumiere.dmx-patch.propose'), [
            'manufacturer' => 'Robe',
            'model' => 'Spiider',
            'modes' => [['name' => 'Mode 1', 'channels' => 600]],
        ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors('modes.0.channels');
        $this->assertSame(0, DmxFixture::count());
    }

    public function test_fixture_management_requires_the_admin_code(): void
    {
        $this->get(route('admin.dmx-fixtures.index'))->assertRedirect(route('admin.login'));
    }

    public function test_admin_can_add_a_fixture_directly_to_the_library(): void
    {
        session(['admin_authenticated' => true]);
        $this->get(route('admin.dmx-fixtures.create'))->assertOk();

        $this->post(route('admin.dmx-fixtures.store'), [
            'manufacturer' => 'Ayrton',
            'model' => 'Perseo',
            'modes' => [['name' => 'Standard', 'channels' => 54]],
        ])->assertRedirect(route('admin.dmx-fixtures.index'));

        $fixture = DmxFixture::firstWhere('model', 'Perseo');
        $this->assertSame(DmxFixtureStatus::Approved, $fixture->status);
        $this->assertTrue($fixture->edited_by_admin);
    }

    public function test_admin_sees_proposals_with_possible_duplicates(): void
    {
        DmxFixture::factory()->withModes()->create(['manufacturer' => 'Robe', 'model' => 'MegaPointe']);
        DmxFixture::factory()->pending()->withModes()->create(['manufacturer' => 'Robe', 'model' => 'Megapointe']);
        session(['admin_authenticated' => true]);

        $response = $this->get(route('admin.dmx-fixtures.index'));

        $response->assertOk();
        $response->assertSee('Doublon possible : Robe MegaPointe');
    }

    public function test_admin_can_approve_a_proposal(): void
    {
        $fixture = DmxFixture::factory()->pending()->withModes()->create();
        session(['admin_authenticated' => true]);

        $this->patch(route('admin.dmx-fixtures.approve', $fixture))->assertRedirect(route('admin.dmx-fixtures.index'));

        $this->assertSame(DmxFixtureStatus::Approved, $fixture->fresh()->status);
    }

    public function test_admin_can_correct_and_approve_a_proposal_in_one_step(): void
    {
        $fixture = DmxFixture::factory()->pending()->withModes()->create(['manufacturer' => 'robe', 'model' => 'spiider']);
        session(['admin_authenticated' => true]);

        $this->get(route('admin.dmx-fixtures.edit', $fixture))->assertOk()->assertSee('Enregistrer et valider');

        $this->put(route('admin.dmx-fixtures.update', $fixture), [
            'manufacturer' => 'Robe',
            'model' => 'Spiider',
            'modes' => [['name' => 'Mode 1', 'channels' => 19], ['name' => 'Mode 2', 'channels' => 30]],
            'approve' => '1',
        ])->assertRedirect(route('admin.dmx-fixtures.index'));

        $fixture->refresh();
        $this->assertSame('Spiider', $fixture->model);
        $this->assertSame(DmxFixtureStatus::Approved, $fixture->status);
        $this->assertTrue($fixture->edited_by_admin);
        $this->assertSame([19, 30], $fixture->modes->pluck('channels')->all());
    }

    public function test_gdtf_import_prefers_manufacturer_files_and_merges_with_the_existing_library(): void
    {
        config(['services.gdtf_share.user' => 'magscene', 'services.gdtf_share.password' => 'secret']);
        $ofl = DmxFixture::factory()->withModes([['name' => 'Ancien', 'channels' => 30]])
            ->create(['manufacturer' => 'Robe', 'model' => 'MegaPointe', 'source' => DmxFixtureSource::OpenFixtureLibrary, 'source_key' => 'robe/megapointe']);
        DmxFixture::factory()->withModes([['name' => 'Corrigé', 'channels' => 20]])
            ->create(['manufacturer' => 'Martin', 'model' => 'MAC Aura XB', 'edited_by_admin' => true]);

        Http::fake([
            'gdtf-share.com/apis/public/login.php' => Http::response(['result' => true]),
            'gdtf-share.com/apis/public/getList.php' => Http::response(['result' => true, 'list' => [
                ['rid' => 1, 'uuid' => 'u-user', 'manufacturer' => 'Robe Lighting', 'fixture' => 'MegaPointe', 'uploader' => 'User', 'lastModified' => 1900000000, 'modes' => [['name' => 'Faux', 'dmxfootprint' => 12]]],
                ['rid' => 2, 'uuid' => 'u-robe', 'manufacturer' => 'Robe Lighting', 'fixture' => 'MegaPointe', 'uploader' => 'Manuf.', 'lastModified' => 1700000000, 'modes' => [['name' => 'Mode 1', 'dmxfootprint' => 34], ['name' => 'Mode 2', 'dmxfootprint' => 39], ['name' => 'Vide', 'dmxfootprint' => 0]]],
                ['rid' => 3, 'uuid' => 'u-aura', 'manufacturer' => 'Martin Professional', 'fixture' => 'MAC Aura XB', 'uploader' => 'Manuf.', 'modes' => [['name' => 'Standard', 'dmxfootprint' => 14]]],
                ['rid' => 4, 'uuid' => 'u-spiider', 'manufacturer' => 'Robe Lighting', 'fixture' => 'Spiider', 'uploader' => 'Manuf.', 'modes' => [['name' => 'Mode 1', 'dmxfootprint' => 19]]],
            ]]),
        ]);

        $this->artisan('dmx:import-gdtf')->assertSuccessful();

        $ofl->refresh();
        $this->assertSame(DmxFixtureSource::GdtfShare, $ofl->source);
        $this->assertSame('Robe', $ofl->manufacturer);
        $this->assertSame([34, 39], $ofl->modes->pluck('channels')->all());
        $this->assertSame(1, DmxFixture::where('match_key', DmxFixture::matchKey('Robe', 'MegaPointe'))->count());
        $this->assertSame([20], DmxFixture::firstWhere('model', 'MAC Aura XB')->modes->pluck('channels')->all());
        $this->assertDatabaseHas('dmx_fixtures', ['manufacturer' => 'Robe', 'model' => 'Spiider', 'source' => 'gdtf']);
        Http::assertSent(fn ($request) => str_ends_with($request->url(), 'login.php') && $request['user'] === 'magscene');
    }

    public function test_gdtf_import_stops_when_the_login_is_refused(): void
    {
        config(['services.gdtf_share.user' => 'magscene', 'services.gdtf_share.password' => 'wrong']);
        Http::fake(['gdtf-share.com/*' => Http::response(['result' => false, 'error' => 'No valid user or password provided.'], 401)]);

        $this->artisan('dmx:import-gdtf')->assertFailed();

        $this->assertSame(0, DmxFixture::count());
    }

    public function test_import_counts_matrix_channels_and_keeps_admin_edits(): void
    {
        $directory = storage_path('framework/testing/ofl-'.uniqid());
        File::ensureDirectoryExists($directory.'/martin');
        File::put($directory.'/manufacturers.json', json_encode(['martin' => ['name' => 'Martin']]));
        File::put($directory.'/martin/mac-aura.json', json_encode([
            'name' => 'MAC Aura',
            'matrix' => ['pixelKeys' => [['A', 'B', 'C']]],
            'modes' => [
                ['name' => 'Standard', 'channels' => ['Dimmer', null, 'Pan']],
                ['name' => 'Pixel', 'channels' => ['Dimmer', ['insert' => 'matrixChannels', 'repeatFor' => 'eachPixelABC', 'templateChannels' => ['Red $pixelKey', 'Green $pixelKey']]]],
            ],
        ]));
        File::put($directory.'/martin/mac-viper.json', json_encode(['name' => 'MAC Viper', 'modes' => [['name' => 'Basic', 'channels' => ['Dimmer']]]]));
        File::put($directory.'/martin/mac-quantum.json', json_encode(['name' => 'MAC Quantum', 'modes' => [['name' => 'Basic', 'channels' => ['Dimmer']]]]));
        DmxFixture::factory()->withModes()->create(['manufacturer' => 'Martin Professional', 'model' => 'MAC-Quantum', 'source' => DmxFixtureSource::GdtfShare, 'source_key' => 'gdtf/quantum']);
        DmxFixture::factory()->withModes([['name' => 'Corrigé', 'channels' => 34]])
            ->create(['manufacturer' => 'Martin', 'model' => 'MAC Viper', 'source' => DmxFixtureSource::OpenFixtureLibrary, 'source_key' => 'martin/mac-viper', 'edited_by_admin' => true]);

        try {
            $this->artisan('dmx:import-ofl', ['--path' => $directory])->assertSuccessful();
        } finally {
            File::deleteDirectory($directory);
        }

        $aura = DmxFixture::firstWhere('source_key', 'martin/mac-aura');
        $this->assertSame([3, 7], $aura->modes->pluck('channels')->all());
        $this->assertSame([34], DmxFixture::firstWhere('source_key', 'martin/mac-viper')->modes->pluck('channels')->all());
        $this->assertNull(DmxFixture::firstWhere('source_key', 'martin/mac-quantum'));
    }
}
