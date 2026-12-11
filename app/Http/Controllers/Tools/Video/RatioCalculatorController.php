<?php

namespace App\Http\Controllers\Tools\Video;

use App\Http\Controllers\Controller;

class RatioCalculatorController extends Controller
{
    public function index()
    {
        return view('tools.video.ratio-calculator.index');
    }
}
