<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_view_the_home_page(): void
    {
        $response = $this->get('/');

        $response->assertOk();
    }

    public function test_guest_can_use_the_ratio_calculator_tool(): void
    {
        $response = $this->get('/outils/video/calcul-ratio');

        $response->assertOk();
    }

    public function test_guest_can_view_the_fixture_library(): void
    {
        $response = $this->get('/outils/lumiere/librairie-fixture');

        $response->assertOk();
    }

    public function test_guest_can_use_the_truss_spacing_tool(): void
    {
        $response = $this->get('/outils/lumiere/repartition-pont');

        $response->assertOk()->assertSee('Répartition sur pont');
    }

    public function test_guest_can_use_the_projection_calculator(): void
    {
        $this->get('/outils/video/calcul-projection')->assertOk()->assertSee('Calcul de projection');
    }

    public function test_guest_can_use_the_signal_bandwidth_tool(): void
    {
        $this->get('/outils/video/debit-signaux')->assertOk()->assertSee('Débit des signaux');
    }

    public function test_guest_is_redirected_to_admin_login_when_visiting_admin_dashboard(): void
    {
        $response = $this->get('/admin');

        $response->assertRedirect(route('admin.login'));
    }
}
