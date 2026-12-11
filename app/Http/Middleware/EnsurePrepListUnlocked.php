<?php

namespace App\Http\Middleware;

use App\Models\PrepList;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePrepListUnlocked
{
    /**
     * Une liste protégée par un code ne s'ouvre (ni ne se modifie) qu'une fois le code saisi
     * dans la session : code de la liste, code maître des admins ou session admin.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $prepList = $request->route('prepList');

        if ($prepList instanceof PrepList && ! $prepList->isUnlockedIn($request->session())) {
            if ($request->expectsJson()) {
                return response()->json(['message' => __('Code de la liste requis : recharge la page.')], 403);
            }

            return redirect()->route('prep-lists.unlock', $prepList);
        }

        return $next($request);
    }
}
