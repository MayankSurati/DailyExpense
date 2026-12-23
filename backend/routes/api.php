<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\RazorpayController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // No login: the request is authenticated by its signature.
    Route::post('razorpay/webhook', [RazorpayController::class, 'webhook']);

    Route::middleware('throttle:10,1')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
    });

    Route::middleware(['auth:sanctum', 'throttle:120,1'])->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('dashboard', DashboardController::class);
        Route::get('expenses/export', [ExpenseController::class, 'export']);
        Route::apiResource('expenses', ExpenseController::class)->except('show');
        Route::apiResource('categories', CategoryController::class)->except('show');
        Route::get('billing', [BillingController::class, 'show']);
        Route::put('billing', [BillingController::class, 'update']);
        Route::post('billing/razorpay/order', [RazorpayController::class, 'order']);
        Route::post('billing/razorpay/verify', [RazorpayController::class, 'verify']);
    });
});
