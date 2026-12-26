<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username')->nullable()->unique()->after('id');
        });
        Schema::table('employees', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('manager_id');
        });
        Schema::table('kpis', function (Blueprint $table) {
            $table->string('category')->default('Keuangan')->after('name');
            $table->string('frequency')->default('Harian')->after('unit');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['username']);
            $table->dropColumn('username');
        });
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn('is_active');
        });
        Schema::table('kpis', function (Blueprint $table) {
            $table->dropColumn(['category', 'frequency']);
        });
    }
};
