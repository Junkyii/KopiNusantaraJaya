<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['hrd', 'manager', 'employee'])->default('employee')->after('name');
            $table->unsignedBigInteger('employee_id')->nullable()->after('role');
        });
        Schema::create('attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assignment_id')->constrained('kpi_assignments')->cascadeOnDelete();
            $table->string('file_name');
            $table->string('path');
            $table->timestamps();
        });
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('action');
            $table->string('target_type')->nullable();
            $table->unsignedBigInteger('target_id')->nullable();
            $table->jsonb('details')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::table('employees', function (Blueprint $table) {
            $table->fullText(['name']);
        });
    }
};
