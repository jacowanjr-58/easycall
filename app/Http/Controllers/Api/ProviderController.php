<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Group;

class ProviderController extends Controller 
{
    public function index(Group $group)
    {
        $providers = $group->providers()->get();
        return response()->json($providers);
    }
}
