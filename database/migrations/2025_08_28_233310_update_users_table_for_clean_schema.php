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
        Schema::table('users', function (Blueprint $table) {
            // Add medical professional fields after name
            $table->string('first_name')->after('name');
            $table->string('last_name')->after('first_name');
            $table->enum('professional_type', ['MD', 'DO', 'PA', 'NP', 'Admin'])->default('Admin')->after('last_name');
            
            // Add additional professional fields
            $table->string('specialty')->nullable()->after('professional_type');
            $table->integer('years_experience')->nullable()->after('specialty');
            $table->enum('system_role', ['super_admin', 'group_admin', 'provider'])->default('provider')->after('years_experience');
            $table->boolean('is_active')->default(true)->after('system_role');
            
            // Add timezone for user preferences
            $table->string('timezone')->default('America/New_York')->after('is_active');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'first_name',
                'last_name', 
                'professional_type',
                'specialty',
                'years_experience',
                'system_role',
                'is_active',
                'timezone'
            ]);
        });
    }
};
