<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // MagTools peut être servi sous un sous-chemin (ex. https://srv-locmat.local/magtools).
        // On aligne la racine des URL sur APP_URL pour que les liens et les assets gardent le préfixe.
        if ($appUrl = config("app.url")) {
            URL::forceRootUrl($appUrl);
        }
    }
}
