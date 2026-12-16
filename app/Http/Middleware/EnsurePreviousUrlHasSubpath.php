<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Quand MagTools est servi sous un sous-chemin (ex. /magtools), le proxy retire ce préfixe
 * avant de transmettre la requête. L'URL précédente enregistrée en session (et un Referer
 * du même site) perdent donc ce préfixe. On le remet pour que les redirections d'erreur de
 * validation, qui utilisent `url()->previous()`, restent dans l'application.
 */
class EnsurePreviousUrlHasSubpath
{
    public function handle(Request $request, Closure $next): Response
    {
        $root = parse_url((string) config('app.url'));
        $rootPath = rtrim($root['path'] ?? '', '/');

        if ($rootPath === '' || ! isset($root['host'])) {
            return $next($request);
        }

        if ($referer = $request->headers->get('referer')) {
            $request->headers->set('referer', $this->withSubpath($referer, $root, $rootPath));
        }

        if ($request->hasSession() && ($previous = $request->session()->previousUrl())) {
            $request->session()->setPreviousUrl($this->withSubpath($previous, $root, $rootPath));
        }

        return $next($request);
    }

    /**
     * @param  array<string, mixed>  $root
     */
    private function withSubpath(string $url, array $root, string $rootPath): string
    {
        $parts = parse_url($url);

        if ($parts === false) {
            return $url;
        }

        if (! isset($parts['host'])) {
            $path = $parts['path'] ?? '/';
            if ($path === $rootPath || str_starts_with($path, $rootPath.'/')) {
                return $url;
            }

            return $rootPath.($path === '/' ? '' : $path)
                .(isset($parts['query']) ? '?'.$parts['query'] : '')
                .(isset($parts['fragment']) ? '#'.$parts['fragment'] : '');
        }

        if (strcasecmp($parts['host'], (string) $root['host']) !== 0) {
            return $url;
        }

        $path = $parts['path'] ?? '/';
        if ($path === $rootPath || str_starts_with($path, $rootPath.'/')) {
            return $url;
        }

        $authority = $parts['host'].(isset($parts['port']) ? ':'.$parts['port'] : '');

        return ($parts['scheme'] ?? $root['scheme'] ?? 'https').'://'.$authority.$rootPath
            .($path === '/' ? '' : $path)
            .(isset($parts['query']) ? '?'.$parts['query'] : '')
            .(isset($parts['fragment']) ? '#'.$parts['fragment'] : '');
    }
}
