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
            $table->string('professional_type')->default('other')->after('email'); // md, app, rn, other
            $table->string('license_number')->nullable()->after('professional_type');
            $table->string('specialty')->nullable()->after('license_number');
            $table->json('certifications')->nullable()->after('specialty'); // Array of certifications
            $table->integer('years_experience')->nullable()->after('certifications');
            $table->boolean('supervising_provider')->default(false)->after('years_experience'); // Can supervise APPs
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'professional_type',
                'license_number',
                'specialty',
                'certifications',
                'years_experience',
                'supervising_provider'
            ]);
        });
    }
};
