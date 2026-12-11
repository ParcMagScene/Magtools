<?php

namespace Tests\Feature;

use App\Enums\PrepCableCategory;
use App\Enums\PrepLineType;
use App\Models\PrepFamily;
use App\Models\PrepFolder;
use App\Models\PrepItem;
use App\Models\PrepList;
use Database\Seeders\PrepItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PrepListTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_page_presents_the_tools_by_department(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertSee('Rack Builder')
            ->assertSee('Répartition sur pont')
            ->assertSee('Calcul de projection');
    }

    public function test_lists_can_be_filtered_by_folder(): void
    {
        $festivals = PrepFolder::factory()->create(['name' => 'Festivals']);
        PrepList::factory()->create(['name' => 'Fréquence 2K26', 'prep_folder_id' => $festivals->id]);
        PrepList::factory()->create(['name' => 'Le Misanthrope']);

        $this->get(route('prep-lists.index', ['dossier' => $festivals->id]))
            ->assertOk()
            ->assertSee('Fréquence 2K26')
            ->assertDontSee('Le Misanthrope');
    }

    public function test_anyone_can_create_a_list_and_open_it_with_the_visible_catalogue(): void
    {
        PrepItem::factory()->create(['reference' => 'KM184']);
        PrepItem::factory()->hidden()->create(['reference' => 'OLD-MIC']);

        $this->post(route('prep-lists.store'), ['name' => 'Fréquence 2K26', 'access_code' => '12a4'])
            ->assertSessionHasErrors('access_code');

        $response = $this->post(route('prep-lists.store'), ['name' => 'Fréquence 2K26', 'dates' => '12-14/06', 'access_code' => '1234']);

        $prepList = PrepList::sole();
        $response->assertRedirect(route('prep-lists.show', $prepList));
        $this->assertNotSame('1234', $prepList->getRawOriginal('access_code'));
        // Le créateur n'a pas à retaper son code.
        $this->get(route('prep-lists.show', $prepList))->assertOk()->assertSee('KM184')->assertDontSee('OLD-MIC');
    }

    public function test_a_protected_list_asks_for_its_code(): void
    {
        $prepList = $this->protectedList('1234');

        $this->get(route('prep-lists.show', $prepList))->assertRedirect(route('prep-lists.unlock', $prepList));
        $this->getJson(route('prep-lists.state', $prepList))->assertForbidden();
        $this->postJson(route('prep-lists.lines.store', $prepList), ['name' => 'Gaffer', 'quantity' => 1])->assertForbidden();
        $this->get(route('prep-lists.unlock', $prepList))->assertOk()->assertSee('Liste protégée');

        $this->post(route('prep-lists.unlock.attempt', $prepList), ['code' => '9999'])->assertSessionHasErrors('code');
        $this->get(route('prep-lists.show', $prepList))->assertRedirect(route('prep-lists.unlock', $prepList));

        $this->post(route('prep-lists.unlock.attempt', $prepList), ['code' => '1234'])->assertRedirect(route('prep-lists.show', $prepList));
        $this->get(route('prep-lists.show', $prepList))->assertOk();
        $this->get(route('prep-lists.show', $this->protectedList('5678')))->assertRedirect();
    }

    public function test_the_master_code_opens_every_list(): void
    {
        config(['admin.prep_lists_master_code' => '2483']);
        $first = $this->protectedList('1234');
        $second = $this->protectedList('5678');

        $this->post(route('prep-lists.unlock.attempt', $first), ['code' => '2483'])->assertRedirect(route('prep-lists.show', $first));

        $this->get(route('prep-lists.show', $first))->assertOk();
        $this->get(route('prep-lists.show', $second))->assertOk();
    }

    public function test_the_admin_session_opens_every_list_and_a_copy_keeps_its_code(): void
    {
        $prepList = $this->protectedList('1234');
        session(['admin_authenticated' => true]);

        $this->get(route('prep-lists.show', $prepList))->assertOk();
        $this->post(route('prep-lists.duplicate', $prepList))->assertRedirect();

        $copy = PrepList::where('name', 'like', '%(copie)')->sole();
        $this->assertTrue(Hash::check('1234', $copy->access_code));
    }

    private function protectedList(string $code): PrepList
    {
        $prepList = PrepList::factory()->make();
        $prepList->access_code = $code;
        $prepList->save();

        return $prepList;
    }

    public function test_a_catalogue_reference_is_added_as_a_rental_line_with_a_copy_of_its_data(): void
    {
        $prepList = PrepList::factory()->create();
        $item = PrepItem::factory()->create(['reference' => 'CABMICRO10', 'name' => 'XLR M/F Long 10M', 'family' => 'Sonorisation']);

        $this->postJson(route('prep-lists.lines.store', $prepList), ['prep_item_id' => $item->id, 'quantity' => 24])
            ->assertCreated()
            ->assertJsonPath('line.reference', 'CABMICRO10')
            ->assertJsonPath('line.lineType', PrepLineType::Rental->value)
            ->assertJsonPath('revision', 1);

        $this->assertDatabaseHas('prep_list_lines', ['prep_list_id' => $prepList->id, 'reference' => 'CABMICRO10', 'name' => 'XLR M/F Long 10M', 'family' => 'Sonorisation', 'quantity' => 24]);
    }

    public function test_a_free_line_needs_a_name_and_defaults_to_the_free_type(): void
    {
        $prepList = PrepList::factory()->create();

        $this->postJson(route('prep-lists.lines.store', $prepList), ['reference' => 'GAF-N50', 'quantity' => 1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->postJson(route('prep-lists.lines.store', $prepList), ['reference' => 'GAF-N50', 'name' => 'Gaffer noir 50 mm', 'quantity' => 6])
            ->assertCreated()
            ->assertJsonPath('line.lineType', PrepLineType::Free->value)
            ->assertJsonPath('line.itemId', null);
    }

    public function test_a_line_can_be_updated_within_the_quantity_limits(): void
    {
        $prepList = PrepList::factory()->create();
        $line = $prepList->lines()->create(['name' => 'Gaffer', 'quantity' => 2, 'line_type' => PrepLineType::Free]);

        $this->patchJson(route('prep-lists.lines.update', [$prepList, $line]), ['quantity' => 8, 'line_type' => PrepLineType::Sale->value, 'comment' => 'noir'])
            ->assertOk()
            ->assertJsonPath('line.quantity', 8)
            ->assertJsonPath('line.lineType', PrepLineType::Sale->value);

        $this->patchJson(route('prep-lists.lines.update', [$prepList, $line]), ['quantity' => 1000])
            ->assertJsonValidationErrors('quantity');
        $this->patchJson(route('prep-lists.lines.update', [$prepList, $line]), ['line_type' => 5])
            ->assertJsonValidationErrors('line_type');
    }

    public function test_line_changes_also_work_when_sent_as_post_with_the_method_header(): void
    {
        $prepList = PrepList::factory()->create();
        $line = $prepList->lines()->create(['name' => 'Gaffer', 'quantity' => 1]);
        $headers = ['X-HTTP-Method-Override' => 'PATCH'];

        $this->postJson(route('prep-lists.lines.update', [$prepList, $line]), ['_method' => 'PATCH', 'quantity' => 15], $headers)
            ->assertOk()
            ->assertJsonPath('line.quantity', 15);
        $this->assertSame(15, $line->fresh()->quantity);

        $this->postJson(route('prep-lists.lines.destroy', [$prepList, $line]), ['_method' => 'DELETE'], ['X-HTTP-Method-Override' => 'DELETE'])->assertOk();
        $this->assertModelMissing($line);
    }

    public function test_a_line_of_another_list_cannot_be_changed(): void
    {
        $prepList = PrepList::factory()->create();
        $otherLine = PrepList::factory()->create()->lines()->create(['name' => 'Gaffer', 'quantity' => 2]);

        $this->patchJson(route('prep-lists.lines.update', [$prepList, $otherLine]), ['quantity' => 5])->assertNotFound();
        $this->deleteJson(route('prep-lists.lines.destroy', [$prepList, $otherLine]))->assertNotFound();
    }

    public function test_lines_can_be_removed_one_by_one_or_all_at_once(): void
    {
        $prepList = PrepList::factory()->create();
        $line = $prepList->lines()->create(['name' => 'Gaffer', 'quantity' => 2]);
        $prepList->lines()->create(['name' => 'Piles AA', 'quantity' => 40]);

        $this->deleteJson(route('prep-lists.lines.destroy', [$prepList, $line]))->assertOk();
        $this->assertSame(1, $prepList->lines()->count());

        $this->deleteJson(route('prep-lists.lines.clear', $prepList))->assertOk();
        $this->assertSame(0, $prepList->lines()->count());
    }

    public function test_state_is_only_sent_when_the_list_changed(): void
    {
        $prepList = PrepList::factory()->create();
        $this->postJson(route('prep-lists.lines.store', $prepList), ['name' => 'Gaffer', 'quantity' => 2])->assertCreated();

        $this->getJson(route('prep-lists.state', [$prepList, 'revision' => 1]))
            ->assertOk()
            ->assertJsonPath('unchanged', true);

        $this->getJson(route('prep-lists.state', [$prepList, 'revision' => 0]))
            ->assertOk()
            ->assertJsonPath('revision', 1)
            ->assertJsonCount(1, 'lines');
    }

    public function test_lines_follow_admin_corrections_and_survive_a_deleted_reference(): void
    {
        $prepList = PrepList::factory()->create();
        $item = PrepItem::factory()->create(['reference' => 'DMX5/10M', 'name' => 'Câble DMX']);
        $prepList->lines()->create(['prep_item_id' => $item->id, 'reference' => 'DMX5/10M', 'name' => 'Câble DMX', 'quantity' => 12]);

        $item->update(['reference' => 'DMX5/010M']);
        $this->getJson(route('prep-lists.state', $prepList))->assertJsonPath('lines.0.reference', 'DMX5/010M');

        $item->delete();
        $this->getJson(route('prep-lists.state', $prepList))
            ->assertJsonPath('lines.0.itemId', null)
            ->assertJsonPath('lines.0.reference', 'DMX5/10M');
    }

    public function test_header_fields_are_saved_but_the_name_cannot_be_emptied(): void
    {
        $prepList = PrepList::factory()->create();
        $folder = PrepFolder::factory()->create();

        $this->patchJson(route('prep-lists.update', $prepList), ['venue' => 'Parc des expos', 'prep_folder_id' => $folder->id])->assertOk();
        $this->assertSame($folder->id, $prepList->fresh()->prep_folder_id);

        $this->patchJson(route('prep-lists.update', $prepList), ['name' => ''])
            ->assertJsonValidationErrors('name');
    }

    public function test_duplicating_a_list_copies_its_lines(): void
    {
        $prepList = PrepList::factory()->create(['name' => 'Fréquence']);
        $prepList->lines()->create(['name' => 'Gaffer', 'quantity' => 4, 'line_type' => PrepLineType::Sale]);

        $this->post(route('prep-lists.duplicate', $prepList))->assertRedirect();

        $copy = PrepList::where('name', 'Fréquence (copie)')->sole()->lines()->sole();
        $this->assertSame(4, $copy->quantity);
        $this->assertSame(PrepLineType::Sale, $copy->line_type);
    }

    public function test_deleting_a_folder_keeps_its_lists(): void
    {
        $folder = PrepFolder::factory()->create();
        $prepList = PrepList::factory()->create(['prep_folder_id' => $folder->id]);

        $this->delete(route('prep-lists.folders.destroy', $folder))->assertRedirect(route('prep-lists.index'));

        $this->assertNull($prepList->fresh()->prep_folder_id);
    }

    public function test_deleting_a_list_removes_its_lines(): void
    {
        $prepList = PrepList::factory()->create();
        $prepList->lines()->create(['name' => 'Gaffer', 'quantity' => 2]);

        $this->delete(route('prep-lists.destroy', $prepList))->assertRedirect(route('prep-lists.index'));

        $this->assertModelMissing($prepList);
        $this->assertDatabaseCount('prep_list_lines', 0);
    }

    public function test_magprep_catalogue_seeder_can_be_replayed_without_overwriting_admin_edits(): void
    {
        $this->seed(PrepItemSeeder::class);
        $count = PrepItem::count();
        PrepItem::where('reference', 'FLEX6')->update(['name' => 'Corrigé par l\'admin']);

        $this->seed(PrepItemSeeder::class);

        $this->assertSame(1558, $count);
        $this->assertSame($count, PrepItem::count());
        $this->assertSame('Corrigé par l\'admin', PrepItem::firstWhere('reference', 'FLEX6')->name);
    }

    public function test_item_management_requires_the_admin_code(): void
    {
        $this->get(route('admin.prep-items.index'))->assertRedirect(route('admin.login'));
    }

    public function test_cable_classification_is_guessed_from_the_name(): void
    {
        $dmx = PrepItem::factory()->make(['reference' => 'DMX5/010M', 'name' => 'Câble DMX 5 pts 10m', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);
        $xlr = PrepItem::factory()->make(['reference' => 'CABMICRO05', 'name' => 'XLR M/F Long 5M', 'family' => 'Sonorisation', 'category' => 'Câblages Audio', 'kind' => 'Cables module']);
        $aes = PrepItem::factory()->make(['reference' => 'CAB-AES05 4P 10M', 'name' => 'XLR AES-EBU M/F 4 Paires Long 10', 'family' => 'Sonorisation', 'category' => 'Câblages Audio', 'kind' => 'Câble AES-EBU']);
        $adapter = PrepItem::factory()->make(['reference' => 'ADAPT DMX 3F/5M', 'name' => 'Adaptateur DMX 3 points femelle vers 5 points mâle', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);
        $kit = PrepItem::factory()->make(['reference' => 'KITCABDMX5P', 'name' => 'Kit DMX 5p(30x3m / 30x5m / 20x10m)', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);
        $multicore = PrepItem::factory()->make(['reference' => 'SOCA05', 'name' => 'Multipaire lumière 8 circ.1,5mm2 M&F 5m', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'Multipaire 8 circuit']);

        $this->assertEquals(['cable_category' => PrepCableCategory::Light, 'cable_section' => 'DMX', 'cable_row' => 'Câble DMX 5 pts', 'cable_length_m' => 10.0], $dmx->guessCableClassification());
        $this->assertSame(['XLR M/F', 5.0], [$xlr->guessCableClassification()['cable_row'], $xlr->guessCableClassification()['cable_length_m']]);
        $this->assertSame(['XLR AES-EBU M/F 4 Paires', 10.0], [$aes->guessCableClassification()['cable_row'], $aes->guessCableClassification()['cable_length_m']]);
        $this->assertSame(5.0, $multicore->guessCableClassification()['cable_length_m']);
        $powercon = PrepItem::factory()->make(['name' => 'Câble DMX 5pts + Powercon 3mètres', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX + POWERCON']);
        $this->assertSame(['Câble DMX 5pts + Powercon', 3.0], [$powercon->guessCableClassification()['cable_row'], $powercon->guessCableClassification()['cable_length_m']]);
        $this->assertSame(PrepItem::CABLE_ACCESSORIES, $adapter->guessCableClassification()['cable_section']);
        $this->assertNull($kit->guessCableClassification()['cable_length_m']);
    }

    public function test_automatic_cable_classification_never_touches_checked_references(): void
    {
        $new = PrepItem::factory()->create(['name' => 'Câble DMX 5 pts 10m', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);
        $checked = PrepItem::factory()->create(['name' => 'Câble DMX 5 pts 20m', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX', 'cable_checked' => true]);
        $notCable = PrepItem::factory()->create(['name' => 'Micro SM58', 'category' => 'Micro']);

        $this->artisan('prep:classify-cables')->assertSuccessful();

        $this->assertSame(PrepCableCategory::Light, $new->fresh()->cable_category);
        $this->assertNull($checked->fresh()->cable_category);
        $this->assertNull($notCable->fresh()->cable_category);
    }

    public function test_admin_can_classify_a_cable_and_mark_a_reference_unavailable(): void
    {
        session(['admin_authenticated' => true]);
        $item = PrepItem::factory()->create(['reference' => 'DMX5/010M', 'name' => 'Câble DMX 5 pts 10m', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);

        $this->get(route('admin.prep-items.cables'))->assertOk()->assertSee('DMX5/010M');

        $this->patch(route('admin.prep-items.update-cable', $item), ['cable_category' => 'light', 'cable_section' => 'DMX', 'cable_row' => 'DMX 5 pts', 'cable_length_m' => 10])
            ->assertRedirect();
        $this->patch(route('admin.prep-items.toggle-unavailable', $item))->assertRedirect();

        $item->refresh();
        $this->assertSame('DMX 5 pts', $item->cable_row);
        $this->assertTrue($item->cable_checked);
        $this->assertTrue($item->unavailable);
        $this->assertFalse($item->hidden);

        $prepList = PrepList::factory()->create();
        $this->get(route('prep-lists.show', $prepList))->assertOk()->assertSee('DMX 5 pts');
    }

    public function test_everything_except_cables_can_be_hidden_at_once(): void
    {
        $cable = PrepItem::factory()->create(['cable_category' => PrepCableCategory::Light, 'cable_row' => 'DMX 5 pts', 'cable_length_m' => 10]);
        $light = PrepItem::factory()->create(['family' => 'Éclairage', 'category' => 'Asservi', 'kind' => 'Spot']);

        $this->artisan('prep:hide-non-cables')->assertSuccessful();

        $this->assertFalse($cable->fresh()->hidden);
        $this->assertTrue($light->fresh()->hidden);
    }

    public function test_imported_references_arrive_hidden(): void
    {
        session(['admin_authenticated' => true]);
        $file = UploadedFile::fake()->createWithContent('export.txt', "Code Libre\tNom\r\nNEW-REF\tNouvelle référence\r\n");

        $this->post(route('admin.prep-items.import'), ['file' => $file])->assertRedirect();

        $this->assertTrue(PrepItem::firstWhere('reference', 'NEW-REF')->hidden);
    }

    public function test_admin_can_choose_the_order_of_the_families(): void
    {
        session(['admin_authenticated' => true]);
        foreach (['Éclairage', 'Sonorisation', 'Structure'] as $family) {
            PrepItem::factory()->create(['family' => $family]);
        }

        $this->post(route('admin.prep-items.move-family'), ['family' => 'Structure', 'direction' => 'up'])->assertRedirect();
        $this->post(route('admin.prep-items.move-family'), ['family' => 'Structure', 'direction' => 'up'])->assertRedirect();

        $this->assertSame(['Structure', 'Éclairage', 'Sonorisation'], PrepFamily::orderedNames()->all());
        $this->get(route('admin.prep-items.index'))->assertOk()->assertSeeInOrder(['Structure', 'Éclairage', 'Sonorisation']);

        $this->post(route('admin.prep-items.rename-node'), ['level' => 'family', 'family' => 'Structure', 'name' => 'Structure et levage'])->assertRedirect();
        $this->assertSame('Structure et levage', PrepFamily::orderedNames()->first());
    }

    public function test_admin_can_hide_every_cable_of_a_tab_then_enable_one(): void
    {
        session(['admin_authenticated' => true]);
        $dmx = PrepItem::factory()->create(['reference' => 'DMX5/010M', 'cable_category' => PrepCableCategory::Light, 'cable_row' => 'DMX 5 pts', 'cable_length_m' => 10]);
        $xlr = PrepItem::factory()->create(['reference' => 'CABMICRO10', 'cable_category' => PrepCableCategory::Sound, 'cable_row' => 'XLR', 'cable_length_m' => 10]);

        $this->get(route('admin.prep-items.cables', ['onglet' => 'light']))->assertOk()->assertSee('Masquer tout');

        $this->post(route('admin.prep-items.cables-visibility'), ['onglet' => 'light', 'hidden' => 1])->assertRedirect();
        $this->assertTrue($dmx->fresh()->hidden);
        $this->assertFalse($xlr->fresh()->hidden);

        $this->patch(route('admin.prep-items.toggle-hidden', $dmx))->assertRedirect();
        $this->assertFalse($dmx->fresh()->hidden);

        $this->post(route('admin.prep-items.cables-visibility'), ['hidden' => 1])->assertRedirect();
        $this->assertTrue($dmx->fresh()->hidden);
        $this->assertTrue($xlr->fresh()->hidden);
        $this->get(route('prep-lists.show', PrepList::factory()->create()))->assertOk()->assertDontSee('DMX5/010M');
    }

    public function test_admin_switches_answer_without_reloading_the_page(): void
    {
        session(['admin_authenticated' => true]);
        $item = PrepItem::factory()->create();

        $this->patchJson(route('admin.prep-items.toggle-hidden', $item))->assertOk()->assertExactJson(['on' => false]);
        $this->assertTrue($item->fresh()->hidden);

        $this->patchJson(route('admin.prep-items.toggle-unavailable', $item))->assertOk()->assertExactJson(['on' => false]);
        $this->assertTrue($item->fresh()->unavailable);

        $this->get(route('admin.prep-items.index'))->assertOk()->assertSee('adminSwitch(false, true)', false);
    }

    public function test_admin_page_shows_a_tree_with_several_families(): void
    {
        session(['admin_authenticated' => true]);
        PrepItem::factory()->create(['family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);
        PrepItem::factory()->create(['family' => 'Sonorisation', 'category' => 'Micro', 'kind' => 'Micro statique']);
        PrepItem::factory()->create(['family' => 'Structure', 'category' => 'Praticables', 'kind' => null]);

        $this->get(route('admin.prep-items.index'))
            ->assertOk()
            ->assertSee('Éclairage')
            ->assertSee('Sonorisation')
            ->assertSee('Praticables');
    }

    public function test_admin_can_add_edit_and_delete_a_reference(): void
    {
        session(['admin_authenticated' => true]);
        $this->get(route('admin.prep-items.create'))->assertOk();

        $this->post(route('admin.prep-items.store'), ['reference' => 'DMX5/010M', 'name' => 'Câble DMX 5 pts 10m', 'family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX'])
            ->assertRedirect();
        $item = PrepItem::sole();

        $this->post(route('admin.prep-items.store'), ['reference' => 'DMX5/010M', 'name' => 'Doublon'])
            ->assertSessionHasErrors('reference');

        $this->get(route('admin.prep-items.edit', $item))->assertOk();
        $this->put(route('admin.prep-items.update', $item), ['reference' => 'DMX5/010M', 'name' => 'Câble DMX 5 points 10 m', 'family' => 'Éclairage', 'hidden' => '1'])
            ->assertRedirect();
        $this->assertTrue($item->fresh()->hidden);

        $this->get(route('admin.prep-items.index'))->assertOk()->assertSee('DMX5/010M');

        $this->delete(route('admin.prep-items.destroy', $item))->assertRedirect();
        $this->assertModelMissing($item);
    }

    public function test_admin_import_adds_new_references_and_reports_duplicates(): void
    {
        session(['admin_authenticated' => true]);
        PrepItem::factory()->create(['reference' => 'KM184']);
        $file = UploadedFile::fake()->createWithContent('export.txt', "Code Libre\tNom\tPrix\r\nkm184\tMicro KM184\t10\r\nCL5 KIT\tConsole CL5\t300\r\nCL5 KIT\tConsole CL5 bis\t300\r\n");

        $this->post(route('admin.prep-items.import'), ['file' => $file])
            ->assertRedirect()
            ->assertSessionHas('import', ['added' => 1, 'duplicates' => ['km184', 'CL5 KIT']]);

        $this->assertDatabaseHas('prep_items', ['reference' => 'CL5 KIT', 'name' => 'Console CL5', 'family' => null]);
    }

    public function test_admin_import_requires_the_expected_columns(): void
    {
        session(['admin_authenticated' => true]);
        $file = UploadedFile::fake()->createWithContent('export.txt', "Code\tDésignation\r\nKM184\tMicro\r\n");

        $this->post(route('admin.prep-items.import'), ['file' => $file])->assertSessionHasErrors('file');
        $this->assertSame(0, PrepItem::count());
    }

    public function test_admin_can_rename_and_hide_a_whole_branch(): void
    {
        session(['admin_authenticated' => true]);
        PrepItem::factory()->count(2)->create(['family' => 'Éclairage', 'category' => 'Câblage', 'kind' => 'DMX']);
        $other = PrepItem::factory()->create(['family' => 'Éclairage', 'category' => 'Asservi', 'kind' => 'Spot']);

        $this->post(route('admin.prep-items.rename-node'), ['level' => 'category', 'family' => 'Éclairage', 'category' => 'Câblage', 'name' => 'Câbles'])->assertRedirect();
        $this->assertSame(2, PrepItem::where('category', 'Câbles')->count());

        $this->post(route('admin.prep-items.hide-node'), ['level' => 'category', 'family' => 'Éclairage', 'category' => 'Câbles', 'hidden' => 1])->assertRedirect();
        $this->assertSame(2, PrepItem::where('hidden', true)->count());
        $this->assertFalse($other->fresh()->hidden);
    }
}
