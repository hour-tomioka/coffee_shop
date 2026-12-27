<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ReceiptController;
use App\Http\Controllers\Api\SettingController;
use App\Http\Controllers\Api\StaffController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Admin and Cashier can read the menu
    Route::middleware('role:admin,cashier')->group(function () {
        // My account: change my own name, phone and password
        Route::put('/me', [AccountController::class, 'update']);
        Route::put('/me/password', [AccountController::class, 'password']);
        Route::post('/me/photo', [AccountController::class, 'uploadPhoto']);
        Route::delete('/me/photo', [AccountController::class, 'removePhoto']);

        Route::get('/categories', [CategoryController::class, 'index']);
        Route::get('/menu-items', [MenuItemController::class, 'index']);

        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus']);

        Route::post('/orders/{order}/payments/cash', [PaymentController::class, 'cash']);
        Route::post('/orders/{order}/payments/khqr', [PaymentController::class, 'khqr']);
        Route::get('/transactions/{transaction}', [PaymentController::class, 'show']);

        Route::get('/orders/{order}/receipt', [ReceiptController::class, 'show']);
        Route::post('/receipts/{receipt}/printed', [ReceiptController::class, 'printed']);
    });

    // Only Admin can change the menu
    Route::middleware('role:admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'show']);

        // Settings: shop, money and KHQR
        Route::get('/settings', [SettingController::class, 'show']);
        Route::put('/settings', [SettingController::class, 'update']);
        Route::post('/settings/test-bakong', [SettingController::class, 'testBakong']);

        // Staff accounts (never deleted, only turned off)
        Route::get('/staff', [StaffController::class, 'index']);
        Route::post('/staff', [StaffController::class, 'store']);
        Route::put('/staff/{staff}', [StaffController::class, 'update']);
        Route::post('/staff/{staff}/photo', [StaffController::class, 'uploadPhoto']);
        Route::delete('/staff/{staff}/photo', [StaffController::class, 'removePhoto']);

        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);

        Route::post('/menu-items', [MenuItemController::class, 'store']);
        Route::post('/menu-items/upload-image', [MenuItemController::class, 'uploadImage']);
        Route::put('/menu-items/{menuItem}', [MenuItemController::class, 'update']);
    });
});