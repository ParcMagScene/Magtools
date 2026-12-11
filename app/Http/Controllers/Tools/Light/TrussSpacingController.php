<?php

namespace App\Http\Controllers\Tools\Light;

use App\Http\Controllers\Controller;
use Illuminate\View\View;

class TrussSpacingController extends Controller
{
    public function index(): View
    {
        return view('tools.light.truss-spacing.index');
    }
}
