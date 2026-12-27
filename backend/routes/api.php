<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ReceiptController;
use App\Models\Staff;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Admin and Cashier can read the menu
    Route::middleware('role:admin,cashier')->group(function () {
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
        Route::get('/staff', fn () => Staff::with('role')->orderBy('full_name')->get());

        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);

        Route::post('/menu-items', [MenuItemController::class, 'store']);
        Route::post('/menu-items/upload-image', [MenuItemController::class, 'uploadImage']);
        Route::put('/menu-items/{menuItem}', [MenuItemController::class, 'update']);
    });
});