<?php

namespace Tests\Feature\Admin;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_area_requires_the_access_code(): void
    {
        $response = $this->get(route('admin.dashboard'));

        $response->assertRedirect(route('admin.login'));
    }

    public function test_guest_can_view_the_admin_login_form(): void
    {
        $response = $this->get(route('admin.login'));

        $response->assertOk();
    }

    public function test_wrong_code_does_not_grant_access(): void
    {
        config(['admin.access_code' => '2456']);

        $response = $this->post(route('admin.login.attempt'), ['code' => '0000']);

        $response->assertSessionHasErrors('code');
        $this->assertNull(session('admin_authenticated'));
    }

    public function test_correct_code_grants_access_to_the_dashboard(): void
    {
        config(['admin.access_code' => '2456']);

        $this->post(route('admin.login.attempt'), ['code' => '2456'])
            ->assertRedirect(route('admin.dashboard'));

        $response = $this->get(route('admin.dashboard'));

        $response->assertOk();
    }

    public function test_logout_revokes_admin_access(): void
    {
        config(['admin.access_code' => '2456']);

        $this->post(route('admin.login.attempt'), ['code' => '2456']);
        $this->post(route('admin.logout'));

        $response = $this->get(route('admin.dashboard'));

        $response->assertRedirect(route('admin.login'));
    }
}
