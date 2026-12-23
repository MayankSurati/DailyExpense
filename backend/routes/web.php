<?php

use Illuminate\Support\Facades\Route;

Route::get('/{path?}', fn () => response()->file(public_path('index.html')))
    ->where('path', '(?!api(?:/|$)|up(?:/|$)).*');
