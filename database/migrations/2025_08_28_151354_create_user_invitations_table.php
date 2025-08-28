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
        Schema::create('user_invitations', function (Blueprint $table) {
            $table->id();
            $table->string('email')->index();
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->foreignId('invited_by_user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('role_in_group')->default('member'); // admin, member
            $table->boolean('can_be_scheduled')->default(true);
            
            // Professional credentials (admin can pre-fill)
            $table->string('professional_type')->default('other');
            $table->string('license_number')->nullable();
            $table->string('specialty')->nullable();
            $table->json('certifications')->nullable();
            $table->integer('years_experience')->nullable();
            $table->boolean('supervising_provider')->default(false);
            
            $table->timestamp('expires_at');
            $table->timestamp('accepted_at')->nullable();
            $table->foreignId('accepted_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->text('admin_notes')->nullable(); // Notes from admin about this person
            $table->timestamps();
            
            $table->index(['email', 'group_id']);
            $table->index('expires_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_invitations');
    }
};
