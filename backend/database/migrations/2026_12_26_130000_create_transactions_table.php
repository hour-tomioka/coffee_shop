<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id('transaction_id');
            $table->foreignId('order_id')->constrained('orders', 'order_id')->restrictOnDelete();
            $table->foreignId('staff_id')->constrained('staff', 'staff_id')->restrictOnDelete();
            $table->string('method', 10); // cash, khqr
            $table->string('currency', 3); // USD, KHR
            // USD amounts are in cents, KHR amounts are in riel
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('received_amount')->nullable();
            $table->unsignedBigInteger('change_amount')->nullable();
            $table->unsignedInteger('exchange_rate'); // riel for 1 USD
            $table->string('status', 10)->index(); // pending, paid, expired, failed
            $table->string('khqr_md5', 32)->nullable()->unique();
            $table->string('bakong_hash', 64)->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
