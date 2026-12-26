<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->string('code')->unique(); $table->timestamps();
        });
        Schema::create('employees', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->string('employee_code')->unique();
            $table->string('email')->unique(); $table->foreignId('department_id')->constrained();
            $table->string('position'); $table->enum('role', ['hrd','manager','employee'])->default('employee');
            $table->foreignId('manager_id')->nullable()->constrained('employees')->nullOnDelete(); $table->timestamps();
        });
        Schema::create('periods', function (Blueprint $table) {
            $table->id(); $table->string('name'); $table->enum('type',['MONTHLY','QUARTERLY','ANNUAL']);
            $table->date('start_date'); $table->date('end_date'); $table->date('deadline_input'); $table->date('deadline_review');
            $table->enum('status',['DRAFT','ACTIVE','REVIEW','CLOSED'])->default('DRAFT'); $table->decimal('capping_percent',5,2)->default(120); $table->timestamps();
        });
        Schema::create('kpis', function (Blueprint $table) {
            $table->id(); $table->string('code')->unique(); $table->string('name'); $table->text('description')->nullable();
            $table->string('unit'); $table->enum('kpi_type',['MAXIMIZE','MINIMIZE'])->default('MAXIMIZE');
            $table->decimal('default_target',12,2); $table->decimal('default_weight',5,2); $table->boolean('is_active')->default(true); $table->timestamps();
        });
        Schema::create('kpi_assignments', function (Blueprint $table) {
            $table->id(); $table->foreignId('employee_id')->constrained(); $table->foreignId('period_id')->constrained(); $table->foreignId('kpi_id')->constrained();
            $table->decimal('target_value',12,2); $table->decimal('weight',5,2); $table->decimal('actual_value',12,2)->nullable();
            $table->decimal('score',8,2)->nullable(); $table->enum('status',['DRAFT','SUBMITTED','REVIEWED','APPROVED'])->default('DRAFT');
            $table->text('note')->nullable(); $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('kpi_assignments'); Schema::dropIfExists('kpis'); Schema::dropIfExists('periods'); Schema::dropIfExists('employees'); Schema::dropIfExists('departments'); }
};
