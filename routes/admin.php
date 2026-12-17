<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\DmxFixtureController;
use App\Http\Controllers\Admin\FixtureCategoryController;
use App\Http\Controllers\Admin\FixtureController;
use App\Http\Controllers\Admin\FixtureFileController;
use App\Http\Controllers\Admin\GelFormatController;
use App\Http\Controllers\Admin\PrepItemController;
use App\Http\Controllers\Admin\RackDeviceController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AdminAuthController::class, 'showLoginForm'])->name('login');
    Route::post('/login', [AdminAuthController::class, 'login'])->name('login.attempt')->middleware('throttle:5,1');
    Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');

    // Aucune route ci-dessous n'est accessible sans avoir validé le code (session admin_authenticated).
    Route::middleware('admin')->group(function () {
        Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');

        Route::resource('fixture-categories', FixtureCategoryController::class)->except('show');
        Route::resource('fixtures', FixtureController::class)->except('show');

        Route::delete('fixtures/{fixture}/files/{file}', [FixtureFileController::class, 'destroy'])->name('fixtures.files.destroy');

        Route::resource('rack-devices', RackDeviceController::class)->except('show');
        Route::patch('rack-devices/{rack_device}/availability', [RackDeviceController::class, 'toggleAvailability'])->name('rack-devices.availability');

        Route::resource('dmx-fixtures', DmxFixtureController::class)->except('show');
        Route::patch('dmx-fixtures/{dmx_fixture}/approve', [DmxFixtureController::class, 'approve'])->name('dmx-fixtures.approve');
        Route::patch('dmx-fixtures/{dmx_fixture}/conso', [DmxFixtureController::class, 'approvePower'])->name('dmx-fixtures.approve-power');
        Route::delete('dmx-fixtures/{dmx_fixture}/conso', [DmxFixtureController::class, 'rejectPower'])->name('dmx-fixtures.reject-power');

        Route::resource('gel-formats', GelFormatController::class)->except(['show', 'create', 'edit']);

        Route::post('prep-items/import', [PrepItemController::class, 'import'])->name('prep-items.import');
        Route::post('prep-items/branche/renommer', [PrepItemController::class, 'renameNode'])->name('prep-items.rename-node');
        Route::post('prep-items/branche/masquer', [PrepItemController::class, 'hideNode'])->name('prep-items.hide-node');
        Route::post('prep-items/familles/deplacer', [PrepItemController::class, 'moveFamily'])->name('prep-items.move-family');
        Route::patch('prep-items/{prep_item}/visibilite', [PrepItemController::class, 'toggleHidden'])->name('prep-items.toggle-hidden');
        Route::patch('prep-items/{prep_item}/disponibilite', [PrepItemController::class, 'toggleUnavailable'])->name('prep-items.toggle-unavailable');
        Route::get('prep-items/cables', [PrepItemController::class, 'cables'])->name('prep-items.cables');
        Route::post('prep-items/cables/ranger', [PrepItemController::class, 'classifyCables'])->name('prep-items.classify-cables');
        Route::post('prep-items/cables/visibilite', [PrepItemController::class, 'cablesVisibility'])->name('prep-items.cables-visibility');
        Route::patch('prep-items/{prep_item}/cable', [PrepItemController::class, 'updateCable'])->name('prep-items.update-cable');
        Route::resource('prep-items', PrepItemController::class)->except('show');
    });
});
