<?php

use App\Http\Middleware\EnsureAdminAccess;
use App\Http\Middleware\EnsurePrepListUnlocked;
use App\Http\Middleware\EnsurePreviousUrlHasSubpath;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Caddy termine le TLS et transmet X-Forwarded-Proto : on lui fait confiance.
        $middleware->trustProxies(at: "*");

        $middleware->alias([
            'admin' => EnsureAdminAccess::class,
            'prep-list.unlocked' => EnsurePrepListUnlocked::class,
        ]);

        // Après StartSession : rétablit le préfixe du sous-chemin dans l'URL précédente.
        $middleware->web(append: [EnsurePreviousUrlHasSubpath::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
