<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->text('default_value')->nullable();
            $table->string('type')->default('string'); // boolean, string, integer, select, json
            $table->string('group')->default('general'); // general, security, maintenance, announcements
            $table->string('label');
            $table->text('description')->nullable();
            $table->json('options')->nullable(); // For select inputs
            $table->string('rules')->nullable(); // Validation rules string
            $table->boolean('is_public')->default(false); // If shared with Inertia frontend
            $table->timestamps();

            $table->index('group');
            $table->index('is_public');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('system_settings');
    }
};
