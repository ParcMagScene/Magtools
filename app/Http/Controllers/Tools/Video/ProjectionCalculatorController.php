<?php

namespace App\Http\Controllers\Tools\Video;

use App\Http\Controllers\Controller;
use Illuminate\View\View;

class ProjectionCalculatorController extends Controller
{
    public function index(): View
    {
        return view('tools.video.projection.index');
    }
}
