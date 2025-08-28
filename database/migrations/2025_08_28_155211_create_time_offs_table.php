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
        Schema::create('time_offs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->enum('type', ['vacation', 'sick', 'personal', 'conference', 'emergency', 'bereavement', 'maternity', 'paternity', 'jury_duty', 'military']);
            $table->date('start_date');
            $table->date('end_date');
            $table->time('start_time')->nullable(); // For partial day time-off
            $table->time('end_time')->nullable();   // For partial day time-off
            $table->boolean('is_partial_day')->default(false);
            $table->text('reason')->nullable();
            $table->text('notes')->nullable(); // Internal admin notes
            $table->enum('status', ['pending', 'approved', 'denied', 'cancelled'])->default('pending');
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('approved_at')->nullable();
            $table->text('admin_notes')->nullable();
            $table->json('coverage_arrangements')->nullable(); // Store coverage details
            $table->boolean('requires_coverage')->default(true);
            $table->enum('priority', ['low', 'normal', 'high', 'emergency'])->default('normal');
            $table->boolean('notify_emergency_contact')->default(false);
            $table->timestamps();
            
            // Indexes for better performance
            $table->index(['user_id', 'group_id']);
            $table->index(['start_date', 'end_date']);
            $table->index('status');
            $table->index('type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('time_offs');
    }
};
