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
        // Drop the existing assignments table and recreate with simplified structure
        Schema::dropIfExists('assignments');
        
        Schema::create('assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('schedule_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->date('date');
            $table->string('shift_type')->default('day'); // day, night, call, etc.
            $table->text('notes')->nullable();
            $table->timestamps();
            
            $table->index(['schedule_id', 'date']);
            $table->unique(['schedule_id', 'user_id', 'date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Restore the original assignments table structure
        Schema::dropIfExists('assignments');
        
        Schema::create('assignments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->constrained()->cascadeOnDelete();
            $t->foreignId('role_id')->constrained()->cascadeOnDelete();
            $t->foreignId('provider_id')->constrained('providers')->cascadeOnDelete();
            $t->timestampTz('start_at');
            $t->timestampTz('end_at');
            $t->string('source')->default('manual');
            $t->uuid('uid')->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['group_id','start_at']);
        });
    }
};
