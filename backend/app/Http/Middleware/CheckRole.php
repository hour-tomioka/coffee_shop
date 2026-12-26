<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $staff = $request->user();

        if (! $staff || ! $staff->is_active || ! in_array($staff->role->code, $roles, true)) {
            return response()->json(['message' => 'You do not have permission.'], 403);
        }

        return $next($request);
    }
}