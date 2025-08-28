<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_generated_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->onDelete('cascade');
            $table->foreignId('created_by')->constrained('users')->onDelete('cascade');
            
            // Schedule metadata
            $table->string('name'); // User-defined name for the schedule
            $table->text('description')->nullable();
            $table->date('start_date');
            $table->date('end_date');
            $table->enum('status', ['draft', 'published', 'archived'])->default('draft');
            
            // AI generation metadata
            $table->string('optimization_strategy'); // 'fairness', 'workload', 'preferences', 'blended'
            $table->json('optimization_parameters'); // Weights and settings for the optimization
            $table->text('ai_prompt')->nullable(); // The natural language prompt used
            $table->json('generation_context'); // Preferences, time-offs, constraints used
            
            // Schedule data
            $table->json('schedule_data'); // The actual schedule assignments
            $table->json('shift_assignments'); // Detailed shift assignments with metadata
            
            // Scoring and metrics
            $table->decimal('overall_score', 5, 2)->default(0); // 0-100 overall quality score
            $table->decimal('fairness_score', 5, 2)->default(0); // Distribution fairness
            $table->decimal('preference_score', 5, 2)->default(0); // User preference satisfaction
            $table->decimal('workload_score', 5, 2)->default(0); // Workload balance
            $table->decimal('coverage_score', 5, 2)->default(0); // Coverage completeness
            $table->decimal('constraint_score', 5, 2)->default(0); // Constraint satisfaction
            $table->json('detailed_metrics'); // Detailed scoring breakdown
            
            // Conflict and validation
            $table->json('conflicts')->nullable(); // Any scheduling conflicts detected
            $table->json('warnings')->nullable(); // Warnings about the schedule
            $table->boolean('has_conflicts')->default(false);
            $table->boolean('overwrites_existing')->default(false);
            
            // AI processing metadata
            $table->integer('generation_time_ms')->nullable(); // Time taken to generate
            $table->string('ai_model_used')->nullable(); // GPT model version used
            $table->json('ai_usage_stats')->nullable(); // Token usage, costs, etc.
            
            $table->timestamps();
            
            // Indexes for performance
            $table->index(['group_id', 'status']);
            $table->index(['start_date', 'end_date']);
            $table->index('overall_score');
            $table->index('created_by');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_generated_schedules');
    }
};
