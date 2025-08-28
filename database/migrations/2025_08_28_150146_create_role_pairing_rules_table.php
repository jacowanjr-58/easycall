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
        Schema::create('role_pairing_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->foreignId('role_id')->constrained()->onDelete('cascade');
            $table->string('requires_pairing_with'); // 'md', 'app', 'rn', etc.
            $table->string('pairing_method')->default('preference'); // 'preference', 'automatic', 'fixed'
            $table->integer('max_pairs_per_supervisor')->default(3); // How many APPs per MD
            $table->boolean('strict_pairing')->default(false); // Must have pair or can't be scheduled
            $table->json('pairing_preferences')->nullable(); // Additional pairing configuration
            $table->timestamps();
            
            $table->unique(['group_id', 'role_id']);
            $table->index(['group_id', 'requires_pairing_with']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('role_pairing_rules');
    }
};
