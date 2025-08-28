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
        Schema::create('user_pairing_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->foreignId('role_id')->constrained()->onDelete('cascade');
            $table->foreignId('preferred_partner_id')->constrained('users')->onDelete('cascade');
            $table->integer('preference_rank')->default(1); // 1 = most preferred
            $table->string('relationship_type')->default('professional'); // professional, mentor, familiar
            $table->text('notes')->nullable();
            $table->timestamps();
            
            $table->unique(['user_id', 'group_id', 'role_id', 'preferred_partner_id'], 'unique_user_role_partner');
            $table->index(['user_id', 'group_id', 'role_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_pairing_preferences');
    }
};
