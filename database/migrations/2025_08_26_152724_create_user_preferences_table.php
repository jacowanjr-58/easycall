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
        Schema::create('user_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->json('scheduling_preferences'); // Preferred days, times, frequency, etc.
            $table->json('availability_constraints')->nullable(); // Hard constraints (unavailable times)
            $table->integer('workload_preference')->default(100); // 0-200, 100 = normal load
            $table->json('ai_settings')->nullable(); // User's AI preference settings
            $table->timestamps();
            
            $table->unique(['user_id', 'group_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_preferences');
    }
};
