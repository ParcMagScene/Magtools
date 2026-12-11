<?php

namespace Tests\Feature;

use App\Models\Fixture;
use App\Models\FixtureCategory;
use App\Models\FixtureFile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FixtureLibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_browse_categories_and_fixtures(): void
    {
        $category = FixtureCategory::create(['name' => 'Wash']);
        $fixture = Fixture::create([
            'fixture_category_id' => $category->id,
            'name' => 'Robe MegaPointe',
        ]);

        $response = $this->get(route('outils.lumiere.fixture-library.index'));
        $response->assertOk()->assertSee('Robe MegaPointe');

        $response = $this->get(route('outils.lumiere.fixture-library.show', $fixture));
        $response->assertOk()->assertSee('Robe MegaPointe');
    }

    public function test_guest_can_download_a_fixture_file(): void
    {
        Storage::fake('public');

        $category = FixtureCategory::create(['name' => 'Wash']);
        $fixture = Fixture::create([
            'fixture_category_id' => $category->id,
            'name' => 'Robe MegaPointe',
        ]);

        $path = UploadedFile::fake()->create('MegaPointe.gdtf', 10)->store('fixtures/'.$fixture->id.'/files', 'public');

        $file = FixtureFile::create([
            'fixture_id' => $fixture->id,
            'original_name' => 'MegaPointe.gdtf',
            'file_path' => $path,
        ]);

        $response = $this->get(route('outils.lumiere.fixture-library.download', [$fixture, $file]));

        $response->assertOk();
    }

    public function test_category_cannot_be_deleted_from_admin_while_it_has_fixtures(): void
    {
        $category = FixtureCategory::create(['name' => 'Spot']);
        Fixture::create(['fixture_category_id' => $category->id, 'name' => 'Viper Profile']);

        session(['admin_authenticated' => true]);

        $response = $this->delete(route('admin.fixture-categories.destroy', $category));

        $response->assertRedirect();
        $this->assertDatabaseHas('fixture_categories', ['id' => $category->id]);
    }
}
