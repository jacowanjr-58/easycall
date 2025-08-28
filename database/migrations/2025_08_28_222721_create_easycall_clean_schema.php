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
        // Groups/Departments - medical practices  
        Schema::create('groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->string('timezone')->default('America/New_York');
            $table->time('default_shift_start')->default('07:00:00');
            $table->integer('default_shift_length_hours')->default(24);
            $table->enum('weekend_policy', ['include', 'exclude', 'rotate'])->default('include');
            $table->enum('dst_policy', ['auto', 'manual', 'ignore'])->default('auto');
            $table->json('settings')->nullable(); // group-specific settings
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // User-Group relationships with roles
        Schema::create('group_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('role_in_group')->default('member'); // admin, member
            $table->boolean('is_primary_group')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['user_id', 'group_id']);
        });

        // Roles/Positions in medical practice
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('name'); // e.g., "Attending", "Resident", "Fellow"
            $table->string('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->json('responsibilities')->nullable(); // what this role does
            $table->json('qualifications')->nullable(); // requirements for this role
            $table->boolean('can_take_call')->default(true);
            $table->boolean('requires_supervision')->default(false);
            $table->integer('max_consecutive_days')->nullable();
            $table->integer('max_hours_per_week')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Shift types (Call, Post-call, etc.)
        Schema::create('shift_types', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('name'); // e.g., "Call", "Post-call", "Vacation"
            $table->string('description')->nullable();
            $table->string('color')->default('#3B82F6'); // UI color
            $table->time('start_time')->default('07:00:00');
            $table->integer('duration_hours')->default(24);
            $table->boolean('counts_as_work')->default(true);
            $table->boolean('affects_next_day')->default(true); // post-call consideration
            $table->integer('rest_hours_after')->default(0); // minimum rest after this shift
            $table->json('rules')->nullable(); // shift-specific rules
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Assignments - who works when
        Schema::create('assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->foreignId('role_id')->nullable()->constrained()->onDelete('set null');
            $table->foreignId('shift_type_id')->constrained()->onDelete('cascade');
            $table->date('date');
            $table->time('shift_start')->default('07:00:00');
            $table->integer('shift_length_hours')->default(24);
            $table->enum('status', ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'])->default('scheduled');
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable(); // extra assignment data
            $table->timestamps();
            $table->index(['date', 'group_id']);
            $table->index(['user_id', 'date']);
        });

        // Time off requests and vacations
        Schema::create('time_off_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->date('start_date');
            $table->date('end_date');
            $table->enum('type', ['vacation', 'sick', 'personal', 'conference', 'other'])->default('vacation');
            $table->enum('status', ['pending', 'approved', 'denied', 'cancelled'])->default('pending');
            $table->text('reason')->nullable();
            $table->text('admin_notes')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('approved_at')->nullable();
            $table->boolean('affects_schedule')->default(true);
            $table->timestamps();
        });

        // User pairing preferences (who likes to work with whom)
        Schema::create('user_pairing_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->foreignId('preferred_partner_id')->constrained('users')->onDelete('cascade');
            $table->enum('preference_type', ['preferred', 'avoid', 'neutral'])->default('preferred');
            $table->integer('strength')->default(5); // 1-10 scale
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['user_id', 'group_id', 'preferred_partner_id']);
        });

        // Group scheduling rules and constraints
        Schema::create('scheduling_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->string('name');
            $table->string('description')->nullable();
            $table->enum('rule_type', ['constraint', 'preference', 'requirement'])->default('constraint');
            $table->json('conditions'); // when this rule applies
            $table->json('actions'); // what to do when conditions are met
            $table->integer('priority')->default(5); // 1-10, higher = more important
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Fairness tracking for call distribution
        Schema::create('fairness_counters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->foreignId('shift_type_id')->constrained()->onDelete('cascade');
            $table->integer('year');
            $table->integer('month');
            $table->integer('count')->default(0);
            $table->integer('target_count')->default(0);
            $table->float('fairness_score')->default(0); // how fair is this distribution
            $table->timestamps();
            $table->unique(['user_id', 'group_id', 'shift_type_id', 'year', 'month'], 'unique_fairness_counter');
        });

        // System-wide holidays and special dates
        Schema::create('holidays', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->nullable()->constrained()->onDelete('cascade'); // null = system-wide
            $table->string('name');
            $table->date('date');
            $table->boolean('is_recurring')->default(false); // annual holiday
            $table->enum('affects_scheduling', ['normal', 'premium_pay', 'avoid_if_possible', 'no_scheduling'])->default('normal');
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Swap requests between users
        Schema::create('swap_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('requester_assignment_id')->constrained('assignments')->onDelete('cascade');
            $table->foreignId('target_assignment_id')->constrained('assignments')->onDelete('cascade');
            $table->foreignId('requester_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('target_user_id')->constrained('users')->onDelete('cascade');
            $table->enum('status', ['pending', 'approved', 'denied', 'cancelled', 'completed'])->default('pending');
            $table->text('reason')->nullable();
            $table->text('admin_notes')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        // Audit log for tracking changes
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->onDelete('set null');
            $table->string('action'); // created, updated, deleted, etc.
            $table->string('model_type'); // Assignment, User, etc.
            $table->unsignedBigInteger('model_id');
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address')->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamps();
            $table->index(['model_type', 'model_id']);
            $table->index(['user_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('swap_requests');
        Schema::dropIfExists('holidays');
        Schema::dropIfExists('fairness_counters');
        Schema::dropIfExists('scheduling_rules');
        Schema::dropIfExists('user_pairing_preferences');
        Schema::dropIfExists('time_off_requests');
        Schema::dropIfExists('assignments');
        Schema::dropIfExists('shift_types');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('group_user');
        Schema::dropIfExists('groups');
    }
};
