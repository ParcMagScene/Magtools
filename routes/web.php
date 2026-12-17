<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\PrepFolderController;
use App\Http\Controllers\PrepListController;
use App\Http\Controllers\PrepListGelController;
use App\Http\Controllers\PrepListLineController;
use App\Http\Controllers\Tools\Light\BlocController;
use App\Http\Controllers\Tools\Light\DmxPatchController;
use App\Http\Controllers\Tools\Light\FixtureLibraryController;
use App\Http\Controllers\Tools\Light\TrussSpacingController;
use App\Http\Controllers\Tools\Sound\RackBuilderController;
use App\Http\Controllers\Tools\Video\ProjectionCalculatorController;
use App\Http\Controllers\Tools\Video\RatioCalculatorController;
use App\Http\Controllers\Tools\Video\SignalBandwidthController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

// "Mes listes" de préparation : partagées, chacune protégée par son code à 4 chiffres.
Route::prefix('listes')->name('prep-lists.')->whereNumber(['prepList', 'line', 'prepFolder'])->group(function () {
    Route::get('/', [PrepListController::class, 'index'])->name('index');
    Route::get('{prepList}/code', [PrepListController::class, 'unlockForm'])->name('unlock');
    Route::post('{prepList}/code', [PrepListController::class, 'unlock'])->name('unlock.attempt')->middleware('throttle:10,1');

    Route::middleware('prep-list.unlocked')->group(function () {
        Route::get('{prepList}', [PrepListController::class, 'show'])->name('show');
        Route::get('{prepList}/etat', [PrepListController::class, 'state'])->name('state');
    });

    Route::middleware('throttle:600,1')->group(function () {
        Route::post('/', [PrepListController::class, 'store'])->name('store');

        Route::middleware('prep-list.unlocked')->group(function () {
            Route::patch('{prepList}', [PrepListController::class, 'update'])->name('update');
            Route::patch('{prepList}/dossier', [PrepListController::class, 'move'])->name('move');
            Route::post('{prepList}/dupliquer', [PrepListController::class, 'duplicate'])->name('duplicate');
            Route::delete('{prepList}', [PrepListController::class, 'destroy'])->name('destroy');

            Route::post('{prepList}/lignes', [PrepListLineController::class, 'store'])->name('lines.store');
            Route::delete('{prepList}/lignes', [PrepListLineController::class, 'clear'])->name('lines.clear');
            Route::post('{prepList}/gelats', [PrepListGelController::class, 'store'])->name('gels.store');
            Route::scopeBindings()->group(function () {
                Route::patch('{prepList}/lignes/{line}', [PrepListLineController::class, 'update'])->name('lines.update');
                Route::delete('{prepList}/lignes/{line}', [PrepListLineController::class, 'destroy'])->name('lines.destroy');
                Route::patch('{prepList}/gelats/{gel}', [PrepListGelController::class, 'update'])->name('gels.update');
                Route::delete('{prepList}/gelats/{gel}', [PrepListGelController::class, 'destroy'])->name('gels.destroy');
            });
        });

        Route::post('dossiers', [PrepFolderController::class, 'store'])->name('folders.store');
        Route::patch('dossiers/{prepFolder}', [PrepFolderController::class, 'update'])->name('folders.update');
        Route::delete('dossiers/{prepFolder}', [PrepFolderController::class, 'destroy'])->name('folders.destroy');
    });
});

// Outils publics : utilisables sans compte, aucune connexion n'est requise.
Route::prefix('outils')->name('outils.')->group(function () {
    Route::prefix('lumiere')->name('lumiere.')->group(function () {
        Route::get('librairie-fixture', [FixtureLibraryController::class, 'index'])->name('fixture-library.index');
        Route::get('librairie-fixture/{fixture}', [FixtureLibraryController::class, 'show'])->name('fixture-library.show');
        Route::get('librairie-fixture/{fixture}/fichiers/{file}', [FixtureLibraryController::class, 'download'])->name('fixture-library.download');
        Route::get('repartition-pont', [TrussSpacingController::class, 'index'])->name('truss-spacing');

        Route::get('patch', [DmxPatchController::class, 'index'])->name('dmx-patch');
        Route::get('patch/machines', [DmxPatchController::class, 'search'])->name('dmx-patch.search');
        Route::post('patch/propositions', [DmxPatchController::class, 'propose'])->name('dmx-patch.propose')->middleware('throttle:20,1');

        Route::get('bloc', [BlocController::class, 'index'])->name('bloc');
        Route::get('bloc/machines', [BlocController::class, 'machines'])->name('bloc.machines');
        Route::post('bloc/machines/{dmxFixture}/conso', [BlocController::class, 'suggestPower'])->name('bloc.suggest-power')->middleware('throttle:30,1');
    });

    Route::prefix('son')->name('son.')->group(function () {
        Route::get('/rack-builder', [RackBuilderController::class, 'index'])->name('rack-builder');
    });

    Route::prefix('video')->name('video.')->group(function () {
        Route::get('/calcul-ratio', [RatioCalculatorController::class, 'index'])->name('ratio-calculator');
        Route::get('/calcul-projection', [ProjectionCalculatorController::class, 'index'])->name('projection');
        Route::get('/debit-signaux', [SignalBandwidthController::class, 'index'])->name('signal-bandwidth');
    });
});

require __DIR__.'/admin.php';
