<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_items', function (Blueprint $table) {
            $table->id('item_id');
            $table->foreignId('category_id')->constrained('categories', 'category_id')->restrictOnDelete();
            $table->string('code', 20)->unique();
            $table->string('name', 100);
            $table->string('picture_url')->nullable();
            $table->decimal('base_price', 8, 2);
            $table->string('item_type', 20)->default('drink');
            $table->unsignedInteger('est_prep_time_minutes')->default(5);
            $table->boolean('is_available')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_items');
    }
};