<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('groups', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('time_zone')->default('America/New_York');
            $t->time('default_shift_start')->default('07:00:00');
            $t->unsignedSmallInteger('default_shift_length_hours')->default(24); // 7a->7a
            $t->string('weekend_policy')->default('fri_sat_sun'); // normal|split|fri_sat_sun
            $t->string('dst_policy')->default('utc');
            $t->timestamps();
        });

        Schema::create('providers', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('email')->nullable();
            $t->string('type')->default('MD'); // MD|DO|PA|NP
            $t->boolean('active')->default(true);
            $t->json('home_calendar_connection')->nullable(); // encrypted tokens (casts)
            $t->timestamps();
        });

        Schema::create('roles', function (Blueprint $t) {
            $t->id();
            $t->string('name'); // Primary, Secondary, Backup, PA_Call
            $t->timestamps();
        });

        Schema::create('group_provider', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->constrained()->cascadeOnDelete();
            $t->foreignId('provider_id')->constrained()->cascadeOnDelete();
            $t->json('eligibility')->nullable(); // {"Primary":true,"Secondary":true,"PA_Call":false}
            $t->unsignedTinyInteger('weight')->default(1); // fairness weight
            $t->timestamps();
            $t->unique(['group_id','provider_id']);
        });

        Schema::create('shift_templates', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->time('start_time')->default('07:00:00');
            $t->time('end_time')->default('07:00:00');
            $t->string('days')->default('mon,tue,wed,thu,fri,sat,sun');
            $t->string('weekend_policy_override')->nullable();
            $t->timestamps();
        });

        Schema::create('assignments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->constrained()->cascadeOnDelete();
            $t->foreignId('role_id')->constrained()->cascadeOnDelete();
            $t->foreignId('provider_id')->constrained('providers')->cascadeOnDelete();
            $t->timestampTz('start_at');
            $t->timestampTz('end_at');
            $t->string('source')->default('manual'); // auto|manual
            $t->uuid('uid')->nullable(); // ICS UID
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['group_id','start_at']);
        });

        Schema::create('vacations', function (Blueprint $t) {
            $t->id();
            $t->foreignId('provider_id')->constrained()->cascadeOnDelete();
            $t->timestampTz('start_at');
            $t->timestampTz('end_at');
            $t->string('reason')->nullable();
            $t->timestamps();
        });

        Schema::create('holidays', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->date('date');
            $t->boolean('is_long_weekend_head')->default(false);
            $t->boolean('is_long_weekend_tail')->default(false);
            $t->timestamps();
            $t->unique(['name','date']);
        });

        Schema::create('holiday_history', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->constrained()->cascadeOnDelete();
            $t->foreignId('role_id')->constrained()->cascadeOnDelete();
            $t->foreignId('provider_id')->constrained()->cascadeOnDelete();
            $t->string('holiday_name');
            $t->unsignedSmallInteger('year');
            $t->timestamps();
            $t->unique(['group_id','role_id','provider_id','holiday_name','year'], 'hh_unique');
        });

        Schema::create('rules', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->constrained()->cascadeOnDelete();
            $t->json('data'); // rules JSON
            $t->timestamps();
            $t->unique('group_id');
        });

        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('group_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('user_id')->nullable();
            $t->string('action');
            $t->json('payload')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('rules');
        Schema::dropIfExists('holiday_history');
        Schema::dropIfExists('holidays');
        Schema::dropIfExists('vacations');
        Schema::dropIfExists('assignments');
        Schema::dropIfExists('shift_templates');
        Schema::dropIfExists('group_provider');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('providers');
        Schema::dropIfExists('groups');
    }
};
