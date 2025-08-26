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
        Schema::create('scheduling_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('name'); // "Weekend Coverage", "Holiday Policy", etc.
            $table->enum('type', ['rotation', 'load_balancing', 'preference_based', 'ai_optimized', 'manual'])->default('rotation');
            $table->json('config'); // Rule-specific configuration
            $table->integer('priority')->default(100); // Higher number = higher priority
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();
            
            $table->index(['group_id', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('scheduling_rules');
    }
};
