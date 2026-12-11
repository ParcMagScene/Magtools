<?php

namespace App\Http\Controllers\Tools\Video;

use App\Http\Controllers\Controller;
use Illuminate\View\View;

class SignalBandwidthController extends Controller
{
    public function index(): View
    {
        return view('tools.video.signal-bandwidth.index');
    }
}
